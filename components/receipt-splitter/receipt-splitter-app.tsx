"use client"

import * as React from "react"
import { ReceiptText, Settings } from "lucide-react"

import { ApiKeyDialog } from "@/components/receipt-splitter/api-key-dialog"
import { ItemSplitList } from "@/components/receipt-splitter/item-split-list"
import { PeopleManager } from "@/components/receipt-splitter/people-manager"
import { ReceiptUploadCard } from "@/components/receipt-splitter/receipt-upload-card"
import { SplitSummaryCard } from "@/components/receipt-splitter/split-summary-card"
import { Button } from "@/components/ui/button"
import {
  calculateSplit,
  DEFAULT_PEOPLE,
  DEMO_RECEIPT,
  type ExtrasSplitMode,
  type Person,
  type ReceiptData,
} from "@/lib/receipt"

const STORAGE_KEY = "splitsnap_custom_gemini_key"

function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback)
  return () => window.removeEventListener("storage", callback)
}

function getStoredApiKey() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? ""
  } catch {
    return ""
  }
}

export function ReceiptSplitterApp() {
  const [people, setPeople] = React.useState<Person[]>(DEFAULT_PEOPLE)
  const [receipt, setReceipt] = React.useState<ReceiptData | null>(null)
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null)
  const [extrasSplitMode, setExtrasSplitMode] =
    React.useState<ExtrasSplitMode>("proportional")
  const [isScanning, setIsScanning] = React.useState(false)
  const [scanError, setScanError] = React.useState<{
    message: string
    code?: string
  } | null>(null)
  const storedApiKey = React.useSyncExternalStore(
    subscribeToStorage,
    getStoredApiKey,
    () => ""
  )
  const [customApiKeyOverride, setCustomApiKeyOverride] = React.useState<
    string | null
  >(null)
  const customApiKey = customApiKeyOverride ?? storedApiKey
  const [isKeyDialogOpen, setIsKeyDialogOpen] = React.useState(false)

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  function handleSaveApiKey(key: string) {
    setCustomApiKeyOverride(key)
    try {
      if (key) {
        window.localStorage.setItem(STORAGE_KEY, key)
      } else {
        window.localStorage.removeItem(STORAGE_KEY)
      }
    } catch {
      // Ignore storage access errors
    }
  }

  async function handleFileSelected(file: File) {
    setScanError(null)
    setIsScanning(true)

    const nextPreview = URL.createObjectURL(file)
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return nextPreview
    })

    try {
      const formData = new FormData()
      formData.append("image", file)

      const headers: HeadersInit = {}
      if (customApiKey.trim()) {
        headers["x-custom-api-key"] = customApiKey.trim()
      }

      const res = await fetch("/api/scan-receipt", {
        method: "POST",
        headers,
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        setScanError({
          code: data?.code,
          message:
            data?.error || "Failed to scan receipt. Please try again.",
        })
        return
      }

      const defaultAssignees = people.map((p) => p.id)
      const parsedReceipt: ReceiptData = {
        merchantName: data.merchantName || "Scanned Receipt",
        currency: data.currency || "$",
        items: (data.items || []).map(
          (
            item: { name: string; quantity: number; unitPrice: number },
            index: number
          ) => ({
            id: `item-${Date.now()}-${index}`,
            name: item.name,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            assignedTo: defaultAssignees,
          })
        ),
        tax: Number(data.tax) || 0,
        serviceCharge: Number(data.serviceCharge) || 0,
        tip: Number(data.tip) || 0,
      }

      setReceipt(parsedReceipt)
    } catch {
      setScanError({
        message:
          "Network error while scanning receipt. Check your connection and try again.",
      })
    } finally {
      setIsScanning(false)
    }
  }

  function handleLoadDemo() {
    setScanError(null)
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    // Map demo assignees to current people if defaults were edited
    const currentIds = people.map((p) => p.id)
    const mappedItems = DEMO_RECEIPT.items.map((item) => {
      const valid = item.assignedTo.filter((id) => currentIds.includes(id))
      return {
        ...item,
        assignedTo: valid.length > 0 ? valid : currentIds,
      }
    })
    setReceipt({
      ...DEMO_RECEIPT,
      items: mappedItems,
    })
  }

  function handleResetReceipt() {
    setReceipt(null)
    setScanError(null)
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
  }

  function handleAddPerson(name: string) {
    const newPerson: Person = {
      id: `person-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
    }
    setPeople((prev) => [...prev, newPerson])
  }

  function handleRenamePerson(id: string, name: string) {
    setPeople((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name } : p))
    )
  }

  function handleRemovePerson(id: string) {
    if (people.length <= 1) return
    setPeople((prev) => prev.filter((p) => p.id !== id))
    setReceipt((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        items: prev.items.map((item) => ({
          ...item,
          assignedTo: item.assignedTo.filter((pid) => pid !== id),
        })),
      }
    })
  }

  function handleTogglePersonOnItem(itemId: string, personId: string) {
    setReceipt((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== itemId) return item
          const exists = item.assignedTo.includes(personId)
          return {
            ...item,
            assignedTo: exists
              ? item.assignedTo.filter((id) => id !== personId)
              : [...item.assignedTo, personId],
          }
        }),
      }
    })
  }

  function handleToggleAllOnItem(itemId: string) {
    const allIds = people.map((p) => p.id)
    setReceipt((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== itemId) return item
          const allSelected = allIds.every((id) =>
            item.assignedTo.includes(id)
          )
          return {
            ...item,
            assignedTo: allSelected ? [] : allIds,
          }
        }),
      }
    })
  }

  const summary = React.useMemo(() => {
    if (!receipt) return null
    return calculateSplit(receipt, people, extrasSplitMode)
  }, [receipt, people, extrasSplitMode])

  return (
    <div className="min-h-svh bg-zinc-950 text-zinc-100">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-5 pb-2">
        <header className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
              <ReceiptText className="size-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-50">
                AI Receipt Splitter
              </h1>
              <p className="text-xs text-zinc-400">
                Snap a receipt, tap who ate what, split fairly
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setIsKeyDialogOpen(true)}
            aria-label="Custom Gemini API key settings"
            className="relative shrink-0 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <Settings className="size-4" />
            {customApiKey && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-emerald-400"
              />
            )}
          </Button>
        </header>

        <ReceiptUploadCard
          isScanning={isScanning}
          hasReceipt={Boolean(receipt)}
          merchantName={receipt?.merchantName}
          previewUrl={previewUrl}
          error={scanError}
          onFileSelected={handleFileSelected}
          onLoadDemo={handleLoadDemo}
          onOpenApiKeyModal={() => setIsKeyDialogOpen(true)}
          onReset={handleResetReceipt}
        />

        <PeopleManager
          people={people}
          onAddPerson={handleAddPerson}
          onRenamePerson={handleRenamePerson}
          onRemovePerson={handleRemovePerson}
        />

        {receipt && summary && (
          <>
            <ItemSplitList
              receipt={receipt}
              people={people}
              extrasSplitMode={extrasSplitMode}
              onTogglePersonOnItem={handleTogglePersonOnItem}
              onToggleAllOnItem={handleToggleAllOnItem}
              onExtrasSplitModeChange={setExtrasSplitMode}
            />

            <SplitSummaryCard
              receipt={receipt}
              summary={summary}
              extrasSplitMode={extrasSplitMode}
            />
          </>
        )}
      </div>

      <ApiKeyDialog
        key={customApiKey}
        open={isKeyDialogOpen}
        onOpenChange={setIsKeyDialogOpen}
        apiKey={customApiKey}
        onSave={handleSaveApiKey}
      />
    </div>
  )
}
