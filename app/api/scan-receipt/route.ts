import { GoogleGenAI, Type } from "@google/genai"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

const receiptSchema = {
  type: Type.OBJECT,
  properties: {
    merchantName: {
      type: Type.STRING,
      description: "Name of the restaurant, cafe, or store on the receipt.",
    },
    currency: {
      type: Type.STRING,
      description: "Currency symbol shown on the receipt, e.g. $, €, £.",
    },
    items: {
      type: Type.ARRAY,
      description:
        "Purchased line items only. Exclude subtotals, tax, service charges, tips, and grand totals.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: "Clean, human-readable item name.",
          },
          quantity: {
            type: Type.NUMBER,
            description: "Quantity purchased (default 1 if omitted).",
          },
          unitPrice: {
            type: Type.NUMBER,
            description:
              "Price per single unit so that quantity * unitPrice equals the item line total.",
          },
        },
        required: ["name", "quantity", "unitPrice"],
      },
    },
    tax: {
      type: Type.NUMBER,
      description: "Total tax amount on the receipt, or 0 if none.",
    },
    serviceCharge: {
      type: Type.NUMBER,
      description:
        "Service charge, auto-gratuity, or mandatory fee amount, or 0 if none.",
    },
    tip: {
      type: Type.NUMBER,
      description: "Tip or voluntary gratuity amount, or 0 if none.",
    },
  },
  required: ["merchantName", "currency", "items", "tax", "serviceCharge", "tip"],
}

interface RawParsedReceipt {
  merchantName?: unknown
  currency?: unknown
  items?: Array<{
    name?: unknown
    quantity?: unknown
    unitPrice?: unknown
  }>
  tax?: unknown
  serviceCharge?: unknown
  tip?: unknown
}

function toSafeNumber(value: unknown, fallback = 0): number {
  const num = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(num) || num < 0) return fallback
  return Math.round((num + Number.EPSILON) * 100) / 100
}

function classifyGeminiError(error: unknown): {
  status: number
  code: string
  message: string
} {
  const raw =
    error instanceof Error ? error.message : typeof error === "string" ? error : ""
  const lower = raw.toLowerCase()

  if (
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("rate limit") ||
    lower.includes("quota")
  ) {
    return {
      status: 429,
      code: "RATE_LIMITED",
      message:
        "Gemini API rate limit reached. Please wait a moment and try again, or enter your own free Google AI Studio key in Settings.",
    }
  }

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("unauthorized") ||
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("permission_denied")
  ) {
    return {
      status: 401,
      code: "INVALID_API_KEY",
      message:
        "Your Gemini API key was rejected. Double-check the key in Settings or your server .env.local file.",
    }
  }

  return {
    status: 500,
    code: "SCAN_FAILED",
    message:
      "Could not extract receipt details from this image. Try a clearer photo or load the demo receipt.",
  }
}

export async function POST(request: Request) {
  try {
    const customApiKey = request.headers.get("x-custom-api-key")?.trim() || ""
    const serverApiKey = process.env.GEMINI_API_KEY?.trim() || ""
    const apiKey = customApiKey || serverApiKey

    if (!apiKey) {
      return NextResponse.json(
        {
          code: "MISSING_API_KEY",
          error:
            "Missing Gemini API key. Add GEMINI_API_KEY to .env.local or tap the gear icon to enter your own free Google AI Studio key.",
        },
        { status: 401 }
      )
    }

    const formData = await request.formData()
    const file = formData.get("image")

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        {
          code: "INVALID_INPUT",
          error: "Please upload a receipt image before scanning.",
        },
        { status: 400 }
      )
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        {
          code: "INVALID_FILE_TYPE",
          error: "Unsupported file type. Please upload a JPG, PNG, or WebP receipt image.",
        },
        { status: 400 }
      )
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          code: "FILE_TOO_LARGE",
          error: "Image is too large (max 10 MB). Please upload a smaller photo.",
        },
        { status: 400 }
      )
    }

    const arrayBuffer = await file.arrayBuffer()
    const base64Data = Buffer.from(arrayBuffer).toString("base64")

    const ai = new GoogleGenAI({ apiKey })

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: file.type,
                data: base64Data,
              },
            },
            {
              text: "Extract all purchased line items, tax, service charge, and tip from this receipt image. For each item, set quantity (default 1) and unitPrice (price for 1 unit so quantity * unitPrice equals the line total). Do not include subtotal, tax, tip, or total rows as line items. If a value is absent, use 0.",
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: receiptSchema,
      },
    })

    const text = response.text
    if (!text) {
      return NextResponse.json(
        {
          code: "EMPTY_RESPONSE",
          error: "Gemini returned an empty response. Please try another receipt image.",
        },
        { status: 502 }
      )
    }

    const parsed = JSON.parse(text) as RawParsedReceipt
    const rawItems = Array.isArray(parsed.items) ? parsed.items : []

    const items = rawItems
      .map((item, idx) => {
        const name =
          typeof item.name === "string" && item.name.trim()
            ? item.name.trim()
            : `Item ${idx + 1}`
        const quantity = Math.max(1, toSafeNumber(item.quantity, 1))
        const unitPrice = toSafeNumber(item.unitPrice, 0)
        return { name, quantity, unitPrice }
      })
      .filter((item) => item.unitPrice > 0 || item.name.length > 0)

    if (items.length === 0) {
      return NextResponse.json(
        {
          code: "NO_ITEMS_FOUND",
          error:
            "No line items could be detected on this image. Please try a sharper photo of the receipt.",
        },
        { status: 422 }
      )
    }

    return NextResponse.json({
      merchantName:
        typeof parsed.merchantName === "string" && parsed.merchantName.trim()
          ? parsed.merchantName.trim()
          : "Scanned Receipt",
      currency:
        typeof parsed.currency === "string" && parsed.currency.trim()
          ? parsed.currency.trim()
          : "$",
      items,
      tax: toSafeNumber(parsed.tax, 0),
      serviceCharge: toSafeNumber(parsed.serviceCharge, 0),
      tip: toSafeNumber(parsed.tip, 0),
    })
  } catch (error) {
    const classified = classifyGeminiError(error)
    return NextResponse.json(
      { code: classified.code, error: classified.message },
      { status: classified.status }
    )
  }
}
