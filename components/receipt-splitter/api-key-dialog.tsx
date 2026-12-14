"use client"

import * as React from "react"
import { Eye, EyeOff, KeyRound, ShieldCheck, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

interface ApiKeyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  apiKey: string
  onSave: (key: string) => void
}

export function ApiKeyDialog({
  open,
  onOpenChange,
  apiKey,
  onSave,
}: ApiKeyDialogProps) {
  const [draft, setDraft] = React.useState(apiKey)
  const [showKey, setShowKey] = React.useState(false)

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setDraft(apiKey)
      setShowKey(false)
    }
    onOpenChange(nextOpen)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSave(draft.trim())
    onOpenChange(false)
  }

  function handleClear() {
    setDraft("")
    onSave("")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="border-zinc-800 bg-zinc-900 text-zinc-100 ring-zinc-800 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-zinc-50">
            <KeyRound className="size-4 text-emerald-400" />
            Custom Gemini API Key
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            Optional: use your own free Google AI Studio key instead of the
            server key. Sent only via{" "}
            <code className="rounded bg-zinc-800 px-1 py-0.5 text-xs text-emerald-300">
              x-custom-api-key
            </code>{" "}
            and stored locally in your browser.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Input
              type={showKey ? "text" : "password"}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="AIzaSy..."
              autoComplete="off"
              spellCheck={false}
              className="h-10 border-zinc-700 bg-zinc-950 pr-10 font-mono text-sm text-zinc-100 placeholder:text-zinc-600 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/25"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? "Hide API key" : "Show API key"}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-zinc-400 transition-colors hover:text-zinc-200"
            >
              {showKey ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-zinc-800 bg-zinc-950/70 p-2.5 text-xs text-zinc-400">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-400" />
            <span>
              Leave blank to use the app&apos;s server-side{" "}
              <code className="text-zinc-300">GEMINI_API_KEY</code>.
            </span>
          </div>

          <DialogFooter className="gap-2 bg-transparent border-t-0 p-0 sm:justify-between">
            {apiKey ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleClear}
                className="gap-1.5"
              >
                <Trash2 className="size-3.5" />
                Clear Key
              </Button>
            ) : (
              <div />
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                className="bg-emerald-500 font-semibold text-zinc-950 hover:bg-emerald-400"
              >
                Save Key
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
