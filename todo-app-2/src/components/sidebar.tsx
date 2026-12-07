"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ListTodo, Plus, StickyNote, Trash2 } from "lucide-react"

import { listColorDotStyle } from "@/lib/colors"
import {
  createList,
  createNote,
  setListOrder,
  setNoteOrder,
  useListTrash,
  useLists,
  useNoteTrash,
  useNotes,
  useStoreHydrated,
  useTrash,
} from "@/lib/store"
import { SortableList } from "@/components/sortable-list"
import { ThemeToggle } from "@/components/theme-toggle"

function SectionHeader({
  label,
  onAdd,
}: {
  label: string
  onAdd: () => void
}) {
  return (
    <div className="flex items-center justify-between px-2 pb-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <button
        type="button"
        onClick={onAdd}
        aria-label={`New ${label.toLowerCase()}`}
        className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  )
}

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const hydrated = useStoreHydrated()
  const lists = useLists()
  const notes = useNotes()
  const trashCount =
    useTrash().length + useListTrash().length + useNoteTrash().length

  const listById = new Map(lists.map((l) => [l.id, l]))
  const noteById = new Map(notes.map((n) => [n.id, n]))

  const rowClass = (active: boolean) =>
    `flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
      active
        ? "bg-accent text-accent-foreground"
        : "text-foreground hover:bg-muted"
    }`

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-border bg-sidebar">
      <div className="flex items-center gap-2 px-4 py-4">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md px-1 py-0.5 hover:bg-muted"
        >
          <ListTodo className="size-5 text-accent" />
          <span className="text-sm font-semibold">Todo App 2</span>
        </Link>
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto px-2 pb-4">
        <section>
          <SectionHeader
            label="Lists"
            onAdd={() => {
              const id = createList("Untitled list")
              router.push(`/list/${id}`)
            }}
          />
          {hydrated && lists.length > 0 ? (
            <SortableList
              value={lists.map((l) => l.id)}
              onOrderChange={setListOrder}
              className="space-y-0.5"
              renderItem={(id) => {
                const list = listById.get(id)
                if (!list) return null
                return (
                  <Link href={`/list/${id}`} className={rowClass(pathname === `/list/${id}`)}>
                    <span
                      aria-hidden
                      className="size-2 shrink-0 rounded-full"
                      style={listColorDotStyle(list.color)}
                    />
                    <span className="truncate">{list.title}</span>
                  </Link>
                )
              }}
            />
          ) : (
            <p className="px-2 text-xs text-muted-foreground">No lists yet</p>
          )}
        </section>
        <section>
          <SectionHeader
            label="Notes"
            onAdd={() => {
              const id = createNote("Untitled note")
              router.push(`/note/${id}`)
            }}
          />
          {hydrated && notes.length > 0 ? (
            <SortableList
              value={notes.map((n) => n.id)}
              onOrderChange={setNoteOrder}
              className="space-y-0.5"
              renderItem={(id) => {
                const note = noteById.get(id)
                if (!note) return null
                return (
                  <Link href={`/note/${id}`} className={rowClass(pathname === `/note/${id}`)}>
                    <StickyNote className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{note.title}</span>
                  </Link>
                )
              }}
            />
          ) : (
            <p className="px-2 text-xs text-muted-foreground">No notes yet</p>
          )}
        </section>
      </div>
      <div className="flex items-center justify-between border-t border-border px-3 py-2">
        <Link
          href="/trash"
          className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
            pathname === "/trash"
              ? "bg-accent text-accent-foreground"
              : "text-foreground hover:bg-muted"
          }`}
        >
          <Trash2 className="size-4" />
          Trash
          {trashCount > 0 && (
            <span className="ml-auto rounded-full bg-muted px-1.5 text-xs text-muted-foreground">
              {trashCount}
            </span>
          )}
        </Link>
        <ThemeToggle />
      </div>
    </aside>
  )
}