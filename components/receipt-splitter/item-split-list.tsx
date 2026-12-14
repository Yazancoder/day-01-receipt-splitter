"use client"

import * as React from "react"
import { Receipt, Scale, Users } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  formatMoney,
  roundCents,
  type ExtrasSplitMode,
  type Person,
  type ReceiptData,
} from "@/lib/receipt"
import { cn } from "@/lib/utils"

interface ItemSplitListProps {
  receipt: ReceiptData
  people: Person[]
  extrasSplitMode: ExtrasSplitMode
  onTogglePersonOnItem: (itemId: string, personId: string) => void
  onToggleAllOnItem: (itemId: string) => void
  onExtrasSplitModeChange: (mode: ExtrasSplitMode) => void
}

export function ItemSplitList({
  receipt,
  people,
  extrasSplitMode,
  onTogglePersonOnItem,
  onToggleAllOnItem,
  onExtrasSplitModeChange,
}: ItemSplitListProps) {
  const currency = receipt.currency || "$"
  const hasExtras =
    receipt.tax > 0 || receipt.serviceCharge > 0 || receipt.tip > 0

  return (
    <div className="space-y-3">
      <Card size="sm" className="border-zinc-800 bg-zinc-900/80 ring-zinc-800">
        <CardHeader className="pb-1">
          <CardTitle className="flex items-center justify-between text-sm font-semibold text-zinc-100">
            <span className="flex items-center gap-2">
              <Receipt className="size-4 text-emerald-400" />
              Line Items ({receipt.items.length})
            </span>
            <span className="text-[11px] font-normal text-zinc-400">
              Tap pills to assign
            </span>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-2.5">
          {receipt.items.map((item) => {
            const lineTotal = roundCents(item.quantity * item.unitPrice)
            const assignedCount = item.assignedTo.filter((id) =>
              people.some((p) => p.id === id)
            ).length
            const allAssigned =
              people.length > 0 && assignedCount === people.length
            const perPersonShare =
              assignedCount > 0 ? lineTotal / assignedCount : null

            return (
              <div
                key={item.id}
                className={cn(
                  "rounded-xl border p-3 transition-colors",
                  assignedCount === 0
                    ? "border-amber-500/40 bg-amber-950/10"
                    : "border-zinc-800 bg-zinc-950/70"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-100">
                      {item.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      {item.quantity > 1 && (
                        <span>
                          {item.quantity} ×{" "}
                          {formatMoney(item.unitPrice, currency)}
                        </span>
                      )}
                      {perPersonShare !== null ? (
                        <span className="text-emerald-400/90">
                          {formatMoney(perPersonShare, currency)} each
                        </span>
                      ) : (
                        <Badge
                          variant="outline"
                          className="h-4 border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] text-amber-300"
                        >
                          Unassigned
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="font-mono text-sm font-semibold text-zinc-100">
                      {formatMoney(lineTotal, currency)}
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {people.map((person) => {
                    const selected = item.assignedTo.includes(person.id)
                    return (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => onTogglePersonOnItem(item.id, person.id)}
                        aria-pressed={selected}
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium transition-all active:scale-95",
                          selected
                            ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300 shadow-xs"
                            : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                        )}
                      >
                        {person.name}
                      </button>
                    )
                  })}

                  {people.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onToggleAllOnItem(item.id)}
                      className={cn(
                        "ml-auto inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-medium transition-colors",
                        allAssigned
                          ? "border-zinc-700 bg-zinc-800 text-zinc-200"
                          : "border-zinc-800 bg-transparent text-zinc-500 hover:border-zinc-700 hover:text-zinc-300"
                      )}
                    >
                      <Users className="size-3" />
                      {allAssigned ? "Clear" : "All"}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>

      {hasExtras && (
        <Card size="sm" className="border-zinc-800 bg-zinc-900/80 ring-zinc-800">
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                <Scale className="size-4 text-emerald-400" />
                <span>Tax, Service & Tip</span>
              </div>

              <Tabs
                value={extrasSplitMode}
                onValueChange={(val) => {
                  if (val === "proportional" || val === "equal") {
                    onExtrasSplitModeChange(val)
                  }
                }}
              >
                <TabsList className="h-7 bg-zinc-950 p-0.5 ring-1 ring-zinc-800">
                  <TabsTrigger
                    value="proportional"
                    className="h-6 px-2.5 text-xs text-zinc-400 data-active:bg-emerald-500/20 data-active:text-emerald-300"
                  >
                    Proportional
                  </TabsTrigger>
                  <TabsTrigger
                    value="equal"
                    className="h-6 px-2.5 text-xs text-zinc-400 data-active:bg-emerald-500/20 data-active:text-emerald-300"
                  >
                    Equal
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2 py-2">
                <p className="text-[11px] text-zinc-400">Tax</p>
                <p className="font-mono text-xs font-semibold text-zinc-100">
                  {formatMoney(receipt.tax, currency)}
                </p>
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2 py-2">
                <p className="text-[11px] text-zinc-400">Service</p>
                <p className="font-mono text-xs font-semibold text-zinc-100">
                  {formatMoney(receipt.serviceCharge, currency)}
                </p>
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2 py-2">
                <p className="text-[11px] text-zinc-400">Tip</p>
                <p className="font-mono text-xs font-semibold text-zinc-100">
                  {formatMoney(receipt.tip, currency)}
                </p>
              </div>
            </div>

            <p className="text-[11px] text-zinc-400">
              {extrasSplitMode === "proportional"
                ? "Tax, service charge, and tip are weighted by each person's item subtotal."
                : "Tax, service charge, and tip are divided equally across everyone."}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
