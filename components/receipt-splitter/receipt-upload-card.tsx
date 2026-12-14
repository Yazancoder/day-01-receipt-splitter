"use client"

import * as React from "react"
import {
  AlertCircle,
  Camera,
  FileImage,
  KeyRound,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface ReceiptUploadCardProps {
  isScanning: boolean
  hasReceipt: boolean
  merchantName?: string
  previewUrl: string | null
  error: { message: string; code?: string } | null
  onFileSelected: (file: File) => void
  onLoadDemo: () => void
  onOpenApiKeyModal: () => void
  onReset: () => void
}

export function ReceiptUploadCard({
  isScanning,
  hasReceipt,
  merchantName,
  previewUrl,
  error,
  onFileSelected,
  onLoadDemo,
  onOpenApiKeyModal,
  onReset,
}: ReceiptUploadCardProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = React.useState(false)

  function handleFiles(files: FileList | null) {
    const file = files?.[0]
    if (file) {
      onFileSelected(file)
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(false)
    if (isScanning) return
    handleFiles(e.dataTransfer.files)
  }

  const isKeyError =
    error?.code === "MISSING_API_KEY" ||
    error?.code === "INVALID_API_KEY" ||
    error?.code === "RATE_LIMITED"

  return (
    <Card className="border-zinc-800 bg-zinc-900/80 ring-zinc-800">
      <CardContent className="space-y-3">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files)
            e.target.value = ""
          }}
        />

        {isScanning ? (
          <div
            aria-live="polite"
            className="space-y-3 rounded-xl border border-emerald-500/30 bg-zinc-950/70 p-4"
          >
            <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-400">
              <Sparkles className="size-4 animate-pulse" />
              <span>Scanning receipt with Gemini AI...</span>
            </div>
            <div className="space-y-2.5">
              <div className="h-4 w-2/5 animate-pulse rounded bg-zinc-800" />
              <div className="h-12 w-full animate-pulse rounded-lg bg-zinc-800/80" />
              <div className="h-12 w-full animate-pulse rounded-lg bg-zinc-800/70" />
              <div className="h-12 w-4/5 animate-pulse rounded-lg bg-zinc-800/60" />
            </div>
          </div>
        ) : hasReceipt ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <div className="flex min-w-0 items-center gap-3">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Uploaded receipt preview"
                  className="size-11 shrink-0 rounded-lg border border-zinc-700 object-cover"
                />
              ) : (
                <div className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  <FileImage className="size-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-zinc-100">
                  {merchantName || "Receipt Loaded"}
                </p>
                <p className="text-xs text-zinc-400">
                  Tap people below each item to split
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => inputRef.current?.click()}
                className="border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-zinc-50"
              >
                <Camera className="size-3.5" />
                New
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={onReset}
                aria-label="Clear receipt"
                className="text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <RotateCcw className="size-3.5" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  inputRef.current?.click()
                }
              }}
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={cn(
                "group flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed px-4 py-7 text-center transition-all outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
                isDragging
                  ? "border-emerald-400 bg-emerald-500/10"
                  : "border-zinc-700 bg-zinc-950/60 hover:border-emerald-500/60 hover:bg-zinc-950"
              )}
            >
              <div className="flex size-11 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 transition-transform group-hover:scale-105">
                <Upload className="size-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-zinc-100">
                  Snap or drop a receipt image
                </p>
                <p className="text-xs text-zinc-400">
                  JPG, PNG, or WebP up to 10 MB
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="h-9 flex-1 bg-emerald-500 font-semibold text-zinc-950 hover:bg-emerald-400"
              >
                <Camera className="size-4" />
                Upload Receipt
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onLoadDemo}
                className="h-9 flex-1 border-zinc-700 bg-zinc-950 text-zinc-200 hover:bg-zinc-800 hover:text-zinc-50"
              >
                <Sparkles className="size-4 text-emerald-400" />
                Load Demo Receipt
              </Button>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-xl border border-red-500/30 bg-red-950/30 p-3 text-xs text-red-200"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-400" />
              <p className="leading-relaxed">{error.message}</p>
            </div>
            {isKeyError && (
              <div className="pl-6">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={onOpenApiKeyModal}
                  className="border-red-400/40 bg-red-950/50 text-red-100 hover:bg-red-900/60"
                >
                  <KeyRound className="size-3" />
                  Enter Custom API Key
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
