"use client"

import * as React from "react"
import { Check, Pencil, Plus, Users, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import type { Person } from "@/lib/receipt"

interface PeopleManagerProps {
  people: Person[]
  onAddPerson: (name: string) => void
  onRenamePerson: (id: string, name: string) => void
  onRemovePerson: (id: string) => void
}

export function PeopleManager({
  people,
  onAddPerson,
  onRenamePerson,
  onRemovePerson,
}: PeopleManagerProps) {
  const [newName, setNewName] = React.useState("")
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [editingValue, setEditingValue] = React.useState("")

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = newName.trim()
    const fallbackName = `Friend ${people.length}`
    onAddPerson(trimmed || fallbackName)
    setNewName("")
  }

  function startEditing(person: Person) {
    setEditingId(person.id)
    setEditingValue(person.name)
  }

  function commitEdit() {
    if (!editingId) return
    const trimmed = editingValue.trim()
    if (trimmed) {
      onRenamePerson(editingId, trimmed)
    }
    setEditingId(null)
    setEditingValue("")
  }

  return (
    <Card size="sm" className="border-zinc-800 bg-zinc-900/80 ring-zinc-800">
      <CardHeader className="pb-1">
        <CardTitle className="flex items-center justify-between text-sm font-semibold text-zinc-100">
          <span className="flex items-center gap-2">
            <Users className="size-4 text-emerald-400" />
            People ({people.length})
          </span>
          <span className="text-[11px] font-normal text-zinc-400">
            Tap name to edit
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {people.map((person) => {
            const isEditing = editingId === person.id
            if (isEditing) {
              return (
                <div
                  key={person.id}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-500/60 bg-zinc-950 py-0.5 pr-1 pl-2.5"
                >
                  <input
                    autoFocus
                    type="text"
                    value={editingValue}
                    onChange={(e) => setEditingValue(e.target.value)}
                    onBlur={commitEdit}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        commitEdit()
                      } else if (e.key === "Escape") {
                        setEditingId(null)
                      }
                    }}
                    className="w-24 bg-transparent text-xs font-medium text-zinc-100 outline-none"
                    aria-label="Edit person name"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={commitEdit}
                    aria-label="Save name"
                    className="rounded-full p-1 text-emerald-400 hover:bg-emerald-500/15"
                  >
                    <Check className="size-3" />
                  </button>
                </div>
              )
            }

            return (
              <div
                key={person.id}
                className="group inline-flex items-center gap-1 rounded-full border border-zinc-700/80 bg-zinc-950/80 py-1 pr-1.5 pl-3 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-600"
              >
                <button
                  type="button"
                  onClick={() => startEditing(person)}
                  className="inline-flex items-center gap-1.5 text-left outline-none focus-visible:text-emerald-400"
                >
                  <span>{person.name}</span>
                  <Pencil className="size-2.5 text-zinc-500 transition-colors group-hover:text-zinc-300" />
                </button>
                {people.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemovePerson(person.id)}
                    aria-label={`Remove ${person.name}`}
                    className="ml-0.5 rounded-full p-0.5 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>
            )
          })}
        </div>

        <form onSubmit={handleAdd} className="flex gap-2">
          <Input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Add friend (e.g. Sam)"
            className="h-8 border-zinc-800 bg-zinc-950 text-xs text-zinc-100 placeholder:text-zinc-500 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
          />
          <Button
            type="submit"
            size="sm"
            variant="outline"
            className="h-8 shrink-0 border-zinc-700 bg-zinc-950 px-3 text-xs text-emerald-400 hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-300"
          >
            <Plus className="size-3.5" />
            Add
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
