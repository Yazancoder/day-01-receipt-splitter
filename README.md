# Day #1 — AI Receipt & Bill Splitter

> Part of the **Daily AI App Challenge** — building and open-sourcing one practical, zero-paywall web app every day using free-tier AI tools.

A mobile-first web application that turns a photo of any restaurant or grocery receipt into an itemized, tap-to-assign bill split in seconds—complete with shared-dish splitting, proportional tax/tip calculation, and a one-click WhatsApp summary.

## Features
- **AI Receipt Extraction:** Upload or drag-and-drop a receipt image to extract every line item (`name`, `quantity`, `unitPrice`), `tax`, `serviceCharge`, and `tip` via Gemini structured JSON output.
- **1-Click Demo Mode:** Includes a built-in **Load Demo Receipt** button so anyone can test the splitting workflow without uploading an image.
- **Tap-to-Assign Splitting:** Add or remove people and tap pills on each item to assign individual orders or split shared dishes equally.
- **Proportional Tax & Tip:** Automatically distributes tax, service charges, and tips proportionally based on each person's subtotal.
- **WhatsApp-Ready Summary:** Copies a clean, itemized breakdown to your clipboard in one tap.
- **Secure Server Route + Optional BYOK:** Uses a server-side Next.js API route (`GEMINI_API_KEY`) out of the box, plus an optional client-side custom API key override stored locally in `localStorage`.

## Tech Stack
- **Framework:** Next.js (App Router), React, TypeScript
- **Styling & UI:** Tailwind CSS, shadcn/ui (`button`, `card`, `badge`, `input`, `tabs`, `dialog`), `lucide-react`
- **AI SDK:** `@google/genai` (`gemini-3.8-flash`)
- **Deployment:** Vercel

## Getting Started

### 1. Clone & Install
```bash
git clone [https://github.com/Yazancoder/day-01-receipt-splitter.git](https://github.com/Yazancoder/day-01-receipt-splitter.git)
cd day-01-receipt-splitter
pnpm install