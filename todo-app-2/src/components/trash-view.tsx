"use client"

import { RotateCcw, X } from "lucide-react"

import { confirm } from "@ui-sdk/react/alert-dialog"

import {
  emptyListTrash,
  emptyNoteTrash,
  emptyTrash,
  purgeTrashedList,
  purgeTrashedNote,
  purgeTrashedTodo,
  restoreTrashedList,
  restoreTrashedNote,
  restoreTrashedTodo,
  useListTrash,
  useLists,
  useNoteTrash,
  useStoreHydrated,
  useTrash,
} from "@/lib/store"
import { trashDaysLeft } from "@/lib/trash"

function Row({
  title,
  subtitle,
  deletedAt,
  onRestore,
  onPurge,
}: {
  title: string
  subtitle?: string
  deletedAt: number
  onRestore: () => void
  onPurge: () => void
}) {
  const days = trashDaysLeft(deletedAt)
  return (
    <li className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">{title}</p>
        {subtitle && (
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>
      <span className="shrink-0 text-xs text-muted-foreground">
        {days} day{days === 1 ? "" : "s"} left
      </span>
      <button
        type="button"
        aria-label={`Restore ${title}`}
        onClick={onRestore}
        className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <RotateCcw className="size-3.5" />
      </button>
      <button
        type="button"
        aria-label={`Delete ${title} forever`}
        onClick={onPurge}
        className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-danger"
      >
        <X className="size-3.5" />
      </button>
    </li>
  )
}

export function TrashView() {
  const hydrated = useStoreHydrated()
  const lists = useLists()
  const trash = useTrash()
  const listTrash = useListTrash()
  const noteTrash = useNoteTrash()

  if (!hydrated) {
    return <div className="p-8 text-sm text-muted-foreground">Loading…</div>
  }

  const total = trash.length + listTrash.length + noteTrash.length
  const listTitle = (id: string) =>
    lists.find((l) => l.id === id)?.title ?? "Deleted list"

  const emptyAll = async () => {
    const yes = await confirm({
      title: "Empty trash?",
      description: `Permanently delete ${total} item${
        total === 1 ? "" : "s"
      }. This cannot be undone.`,
      confirmLabel: "Empty trash",
    })
    if (!yes) return
    // No undo offer here: the confirm dialog is the guard, and trashed items
    // live outside the lists/notes snapshot undoLast restores.
    emptyTrash()
    emptyListTrash()
    emptyNoteTrash()
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Trash</h1>
          <p className="text-sm text-muted-foreground">
            Items stay for 30 days, then disappear on their own.
          </p>
        </div>
        <button
          type="button"
          disabled={total === 0}
          onClick={emptyAll}
          className="rounded-lg border border-border px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
        >
          Empty trash
        </button>
      </header>

      {total === 0 ? (
        <p className="text-sm text-muted-foreground">Trash is empty.</p>
      ) : (
        <div className="space-y-6">
          {trash.length > 0 && (
            <section>
              <h2 className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Tasks
              </h2>
              <ul className="space-y-0.5">
                {trash.map((entry) => (
                  <Row
                    key={entry.id}
                    title={entry.title}
                    subtitle={`from ${listTitle(entry.listId)}`}
                    deletedAt={entry.deletedAt}
                    onRestore={() => restoreTrashedTodo(entry.id)}
                    onPurge={() => purgeTrashedTodo(entry.id)}
                  />
                ))}
              </ul>
            </section>
          )}
          {listTrash.length > 0 && (
            <section>
              <h2 className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Lists
              </h2>
              <ul className="space-y-0.5">
                {listTrash.map((entry) => (
                  <Row
                    key={entry.id}
                    title={entry.title}
                    subtitle={`${entry.todos.length} task${
                      entry.todos.length === 1 ? "" : "s"
                    }`}
                    deletedAt={entry.deletedAt}
                    onRestore={() => restoreTrashedList(entry.id)}
                    onPurge={() => purgeTrashedList(entry.id)}
                  />
                ))}
              </ul>
            </section>
          )}
          {noteTrash.length > 0 && (
            <section>
              <h2 className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Notes
              </h2>
              <ul className="space-y-0.5">
                {noteTrash.map((entry) => (
                  <Row
                    key={entry.id}
                    title={entry.title}
                    deletedAt={entry.deletedAt}
                    onRestore={() => restoreTrashedNote(entry.id)}
                    onPurge={() => purgeTrashedNote(entry.id)}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  )
}