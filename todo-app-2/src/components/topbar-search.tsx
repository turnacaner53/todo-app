"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ListTodo, Search, StickyNote } from "lucide-react"

import { searchAll } from "@/lib/search"
import { useLists, useNotes } from "@/lib/store"
import type { SearchHit } from "@/lib/types"

export function TopbarSearch() {
  const router = useRouter()
  const lists = useLists()
  const notes = useNotes()
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const hits = open && query.trim() ? searchAll(lists, notes, query) : []

  useEffect(() => {
    const focus = () => inputRef.current?.focus()
    window.addEventListener("todo:focus-search", focus)
    return () => window.removeEventListener("todo:focus-search", focus)
  }, [])

  const go = (hit: SearchHit) => {
    setOpen(false)
    setQuery("")
    if (hit.kind === "list") router.push(`/list/${hit.id}`)
    else if (hit.kind === "note") router.push(`/note/${hit.id}`)
    else if (hit.listId) router.push(`/list/${hit.listId}`)
  }

  return (
    <div className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={inputRef}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false)
        }}
        placeholder="Search tasks and notes"
        aria-label="Search tasks and notes"
        className="h-8 w-full rounded-lg border border-border bg-background pl-8 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />
      {open && query.trim() && (
        <div className="absolute z-40 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-border bg-card shadow-lg">
          {hits.length === 0 ? (
            <p className="px-3 py-2 text-sm text-muted-foreground">
              No matches.
            </p>
          ) : (
            hits.map((hit) => (
              <button
                key={`${hit.kind}:${hit.id}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(hit)}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
              >
                {hit.kind === "note" ? (
                  <StickyNote className="size-3.5 shrink-0 text-muted-foreground" />
                ) : (
                  <ListTodo className="size-3.5 shrink-0 text-muted-foreground" />
                )}
                <span className="min-w-0 flex-1 truncate">{hit.title}</span>
                {hit.subtitle && (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {hit.subtitle}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}