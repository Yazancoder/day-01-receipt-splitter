"use client"

import * as React from "react"
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  formatMoney,
  formatWhatsAppSummary,
  roundCents,
  type ExtrasSplitMode,
  type ReceiptData,
  type SplitSummary,
} from "@/lib/receipt"

interface SplitSummaryCardProps {
  receipt: ReceiptData
  summary: SplitSummary
  extrasSplitMode: ExtrasSplitMode
}

export function SplitSummaryCard({
  receipt,
  summary,
  extrasSplitMode,
}: SplitSummaryCardProps) {
  const [copied, setCopied] = React.useState(false)
  const [isExpanded, setIsExpanded] = React.useState(true)
  const currency = receipt.currency || "$"

  async function handleCopy() {
    const text = formatWhatsAppSummary(receipt, summary, extrasSplitMode)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      const textarea = document.createElement("textarea")
      textarea.value = text
      textarea.style.position = "fixed"
      textarea.style.opacity = "0"
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand("copy")
      document.body.removeChild(textarea)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="sticky bottom-0 z-30 -mx-4 mt-2 border-t border-zinc-800 bg-zinc-950 px-4 pt-3 pb-4 shadow-[0_-16px_40px_rgba(0,0,0,0.9)]">
      <div className="space-y-2.5 rounded-2xl border border-emerald-500/40 bg-zinc-900 p-3.5 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left outline-none"
            aria-expanded={isExpanded}
          >
            <div>
              <p className="text-xs font-semibold tracking-wide text-emerald-400 uppercase">
                Split Breakdown
              </p>
              <p className="text-xs text-zinc-400">
                Total bill{" "}
                <span className="font-mono font-semibold text-zinc-100">
                  {formatMoney(summary.grandTotal, currency)}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              {summary.unassignedItemCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300">
                  <AlertTriangle className="size-3" />
                  <span>{summary.unassignedItemCount} unassigned</span>
                </span>
              )}
              <span className="flex size-7 items-center justify-center rounded-lg border border-zinc-700/80 bg-zinc-950 text-zinc-300">
                {isExpanded ? (
                  <ChevronDown className="size-4" />
                ) : (
                  <ChevronUp className="size-4" />
                )}
              </span>
            </div>
          </button>
        </div>

        {isExpanded ? (
          <div className="max-h-52 divide-y divide-zinc-800 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950">
            {summary.breakdowns.map((b) => {
              const extras = roundCents(
                b.taxShare + b.serviceChargeShare + b.tipShare
              )
              return (
                <div
                  key={b.person.id}
                  className="flex items-center justify-between gap-3 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-zinc-100">
                      {b.person.name}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {b.assignedItems.length > 0
                        ? `Items ${formatMoney(b.itemsSubtotal, currency)}${
                            extras > 0
                              ? ` + Tax/Tip ${formatMoney(extras, currency)}`
                              : ""
                          }`
                        : "No items assigned"}
                    </p>
                  </div>

                  <span className="font-mono text-base font-bold text-emerald-400">
                    {formatMoney(b.total, currency)}
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {summary.breakdowns.map((b) => (
              <div
                key={b.person.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs"
              >
                <span className="font-medium text-zinc-200">
                  {b.person.name}
                </span>
                <span className="font-mono font-semibold text-emerald-400">
                  {formatMoney(b.total, currency)}
                </span>
              </div>
            ))}
          </div>
        )}

        <Button
          type="button"
          onClick={handleCopy}
          className="h-10 w-full bg-emerald-500 font-semibold text-zinc-950 hover:bg-emerald-400"
        >
          {copied ? (
            <>
              <Check className="size-4" />
              Copied for WhatsApp!
            </>
          ) : (
            <>
              <Copy className="size-4" />
              Copy Split Summary
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
