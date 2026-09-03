"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ListTodo, Plus, StickyNote, Trash2, Undo2, X } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { NoteCard } from "@/components/note-card"
import { TaskListCard } from "@/components/task-list-card"
import { Button } from "@/components/ui/button"
import {
  addList,
  addNote,
  emptyListTrash,
  emptyNoteTrash,
  moveItemToIndex,
  moveListToTrash,
  moveNoteToTrash,
  purgeTrashList,
  purgeTrashNote,
  restoreTrashList,
  restoreTrashNote,
  trashDaysLeft,
  useItemOrder,
  useListTrash,
  useNoteTrash,
  useNotes,
  useTaskLists,
} from "@/lib/todo-store"

type PendingTrash = { kind: "list" | "note"; id: string }
type DraggedItem = { kind: "list" | "note"; id: string }
type DropTarget = {
  /** Virtual insertion index: [...lists, ...notes] order, dragged item included */
  t: number
  left: number
  width: number
  top: number
}

const COLUMN_GAP = 16

function EmptyHome({
  onNewList,
  onNewNote,
}: {
  onNewList: () => void
  onNewNote: () => void
}) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center py-16 text-center">
      <div className="flex size-16 items-center justify-center rounded-3xl border border-border bg-card shadow-sm">
        <ListTodo className="size-7 text-primary" />
      </div>
      <h2 className="mt-5 text-lg font-semibold">Nothing here yet</h2>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
        Create your first task list or jot down a quick note. Drag cards onto
        the trash to delete, and reorder them by dragging.
      </p>
      <div className="mt-6 flex items-center gap-2">
        <Button type="button" onClick={onNewList}>
          <Plus className="size-4" />
          New task list
        </Button>
        <Button type="button" variant="outline" onClick={onNewNote}>
          <StickyNote className="size-4" />
          New note
        </Button>
      </div>
    </div>
  )
}

export default function Home() {
  const router = useRouter()
  const lists = useTaskLists()
  const notes = useNotes()
  const order = useItemOrder()

  const [dragging, setDragging] = React.useState<DraggedItem | null>(null)
  const [dropTarget, setDropTarget] = React.useState<DropTarget | null>(null)
  const [trashHover, setTrashHover] = React.useState(false)
  const [trashOpen, setTrashOpen] = React.useState(false)
  const [pendingTrash, setPendingTrash] = React.useState<PendingTrash | null>(
    null
  )
  const trashPopupRef = React.useRef<HTMLDivElement>(null)
  const gridRef = React.useRef<HTMLDivElement>(null)
  const trash = useListTrash()
  const noteTrash = useNoteTrash()
  const trashCount = trash.length + noteTrash.length

  React.useEffect(() => {
    if (!trashOpen) return
    const onMouseDown = (e: MouseEvent) => {
      if (
        trashPopupRef.current &&
        !trashPopupRef.current.contains(e.target as Node)
      ) {
        setTrashOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTrashOpen(false)
    }
    document.addEventListener("mousedown", onMouseDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onMouseDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [trashOpen])

  const seqIndexOf = (id: string) => order.findIndex((x) => x === id)

  const computeDropTarget = (
    clientX: number,
    clientY: number
  ): DropTarget | null => {
    const grid = gridRef.current
    if (!grid || !dragging) return null
    const L = lists.length
    const N = notes.length
    if (L + N < 2) return null

    const rect = grid.getBoundingClientRect()
    const vw = window.innerWidth
    const n = vw < 640 ? 1 : vw < 1024 ? 2 : 3
    const colW = (rect.width - COLUMN_GAP * (n - 1)) / n
    const columnOfX = (x: number) => {
      const c = Math.floor((x - rect.left) / (colW + COLUMN_GAP))
      return Math.max(0, Math.min(n - 1, c))
    }

    const el = document.elementFromPoint(clientX, clientY)
    const cardEl = el?.closest<HTMLElement>("[data-card-id]")
    if (cardEl) {
      const id = cardEl.dataset.cardId ?? ""
      if (id === dragging.id) return null
      const cr = cardEl.getBoundingClientRect()
      const placeAfter = clientY > cr.top + cr.height / 2
      return {
        t: seqIndexOf(id) + (placeAfter ? 1 : 0),
        left: Math.round(cr.left),
        width: Math.round(cr.width),
        top: Math.round(placeAfter ? cr.bottom + COLUMN_GAP / 2 : cr.top - COLUMN_GAP / 2),
      }
    }

    const c = columnOfX(clientX)
    // Even distribution: the first `extra` columns hold `base + 1` cards,
    // the rest `base` (matches CSS multi-column balancing for equal
    // card heights). Dropping in column c's empty space takes the last
    // slot of that column, so the card lands inside the dropped column.
    const total = L + N
    const base = Math.floor(total / n)
    const extra = total % n
    const tBoundary = Math.max(
      0,
      (c + 1) * base + Math.min(c + 1, extra) - 1
    )
    const i_d = seqIndexOf(dragging.id)
    const p = tBoundary - (tBoundary > i_d ? 1 : 0)
    const t = p + (p > i_d ? 1 : 0)

    const nodeById = (id: string) =>
      grid.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"]`)
    const lineNode = nodeById(order[tBoundary] ?? "")
    const lineBelow = tBoundary >= total - 1
    const lr = lineNode?.getBoundingClientRect()
    return {
      t,
      left: lr
        ? Math.round(lr.left)
        : Math.round(rect.left + c * (colW + COLUMN_GAP)),
      width: lr ? Math.round(lr.width) : Math.round(colW),
      top: lr
        ? Math.round(
            lineBelow ? lr.bottom + COLUMN_GAP / 2 : lr.top - COLUMN_GAP / 2
          )
        : Math.round(clientY),
    }
  }

  const handleGridDragOver = (e: React.DragEvent<HTMLElement>) => {
    if (!dragging) return
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    const target = computeDropTarget(e.clientX, e.clientY)
    setDropTarget((prev) =>
      prev &&
      target &&
      prev.t === target.t &&
      prev.top === target.top &&
      prev.left === target.left
        ? prev
        : target
    )
  }

  const handleGridDrop = (e: React.DragEvent<HTMLElement>) => {
    if (!dragging) return
    e.preventDefault()
    const target = computeDropTarget(e.clientX, e.clientY)
    if (target) {
      const i_d = seqIndexOf(dragging.id)
      const shifted = target.t - (target.t > i_d ? 1 : 0)
      moveItemToIndex(dragging.id, shifted)
    }
    setDragging(null)
    setDropTarget(null)
  }

  const handleDragEnd = () => {
    setDragging(null)
    setDropTarget(null)
  }

  const handleDropOnTrash = () => {
    setTrashHover(false)
    if (!dragging) return
    setDragging(null)
    setPendingTrash(dragging)
  }

  const confirmMoveToTrash = () => {
    if (pendingTrash) {
      if (pendingTrash.kind === "list") moveListToTrash(pendingTrash.id)
      else moveNoteToTrash(pendingTrash.id)
    }
    setPendingTrash(null)
  }

  const pendingList =
    pendingTrash?.kind === "list"
      ? lists.find((l) => l.id === pendingTrash.id)
      : undefined
  const pendingNote =
    pendingTrash?.kind === "note"
      ? notes.find((n) => n.id === pendingTrash.id)
      : undefined

  const clearBothTrashes = () => {
    emptyListTrash()
    emptyNoteTrash()
  }

  return (
    <AppShell>
      <main
        className="min-h-0 flex-1 overflow-y-auto"
        onDragOver={handleGridDragOver}
        onDrop={handleGridDrop}
      >
        <div className="mx-auto w-full max-w-5xl px-4 pb-4 pt-4 sm:px-6">
          {lists.length === 0 && notes.length === 0 ? (
            <EmptyHome
              onNewList={() => router.push(`/list/${addList("New tasks")}`)}
              onNewNote={() => router.push(`/note/${addNote("New note")}`)}
            />
          ) : (
          <div ref={gridRef} className="columns-1 gap-4 sm:columns-2 lg:columns-3">
            {order.map((id, index) => {
              const list = lists.find((l) => l.id === id)
              if (list) {
                return (
                  <TaskListCard
                    key={id}
                    list={list}
                    index={index}
                    isDragging={
                      dragging?.kind === "list" && dragging.id === list.id
                    }
                    onOpen={(lid) => router.push(`/list/${lid}`)}
                    onTrash={(lid) => setPendingTrash({ kind: "list", id: lid })}
                    onDragStart={(lid) => setDragging({ kind: "list", id: lid })}
                    onDragEnd={() => {
                      handleDragEnd()
                      setTrashHover(false)
                    }}
                  />
                )
              }
              const note = notes.find((n) => n.id === id)
              if (!note) return null
              return (
                <NoteCard
                  key={id}
                  note={note}
                  index={index}
                  isDragging={
                    dragging?.kind === "note" && dragging.id === note.id
                  }
                  onOpen={(nid) => router.push(`/note/${nid}`)}
                  onTrash={(nid) => setPendingTrash({ kind: "note", id: nid })}
                  onDragStart={(nid) => setDragging({ kind: "note", id: nid })}
                  onDragEnd={() => {
                    handleDragEnd()
                    setTrashHover(false)
                  }}
                />
              )
            })}
          </div>
          )}
        </div>
      </main>

      {dropTarget && (
        <div
          className="pointer-events-none fixed z-40 h-1 rounded-full bg-primary shadow-sm"
          style={{
            left: dropTarget.left,
            width: dropTarget.width,
            top: dropTarget.top - 2,
          }}
        />
      )}

      <div
        ref={trashPopupRef}
        className="fixed right-5 bottom-16 z-40 flex flex-col items-end"
      >
        {trashOpen && (
          <div className="mb-2 w-80 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-md animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-1 fill-mode-both duration-150">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              Trash · {trashCount} item{trashCount === 1 ? "" : "s"}
            </p>
            {trashCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="text-muted-foreground hover:text-destructive dark:hover:text-red-400"
                onClick={clearBothTrashes}
              >
                Empty trash
              </Button>
            )}
          </div>
          {trashCount === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Task lists and notes you drop here will appear for 30 days
            </p>
          ) : (
            <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto">
              {trash.map((item) => (
                <li
                  key={`list-${item.id}-${item.deletedAt}`}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-muted-foreground line-through">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground/70">
                      List · {item.todos.length} task
                      {item.todos.length === 1 ? "" : "s"} ·{" "}
                      {trashDaysLeft(item.deletedAt)} day
                      {trashDaysLeft(item.deletedAt) === 1 ? "" : "s"} left
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Restore ${item.title}`}
                    onClick={() => restoreTrashList(item.id)}
                  >
                    <Undo2 className="size-3.5 text-muted-foreground" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${item.title} forever`}
                    className="hover:text-destructive dark:hover:text-red-400"
                    onClick={() => purgeTrashList(item.id)}
                  >
                    <X className="size-3.5 text-muted-foreground" />
                  </Button>
                </li>
              ))}
              {noteTrash.map((item) => (
                <li
                  key={`note-${item.id}-${item.deletedAt}`}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-muted-foreground line-through">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground/70">
                      Note · {trashDaysLeft(item.deletedAt)} day
                      {trashDaysLeft(item.deletedAt) === 1 ? "" : "s"} left
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Restore ${item.title}`}
                    onClick={() => restoreTrashNote(item.id)}
                  >
                    <Undo2 className="size-3.5 text-muted-foreground" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${item.title} forever`}
                    className="hover:text-destructive dark:hover:text-red-400"
                    onClick={() => purgeTrashNote(item.id)}
                  >
                    <X className="size-3.5 text-muted-foreground" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          </div>
        )}
        <Button
          variant="secondary"
          aria-label="Open trash"
          aria-expanded={trashOpen}
          className={`relative size-12 rounded-2xl shadow-md transition-transform ${
            trashHover ? "scale-110 ring-2 ring-destructive/60" : ""
          }`}
          onDragOver={(e) => {
            if (!dragging) return
            e.preventDefault()
            e.dataTransfer.dropEffect = "move"
            setTrashHover(true)
          }}
          onDragLeave={() => setTrashHover(false)}
          onDrop={(e) => {
            e.preventDefault()
            handleDropOnTrash()
          }}
          onClick={() => setTrashOpen((open) => !open)}
        >
          <Trash2
            className={`size-6 ${trashHover ? "text-destructive dark:text-red-400" : ""}`}
          />
          {trashCount > 0 && (
            <span className="absolute -top-1 -right-1 flex min-w-4.5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-semibold text-white">
              {trashCount}
            </span>
          )}
        </Button>
      </div>

      {pendingTrash && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in fill-mode-both duration-150"
          onClick={() => setPendingTrash(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-lg animate-in fade-in-0 zoom-in-95 fill-mode-both duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold">
              Move {pendingTrash.kind} to trash?
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              &quot;{pendingList?.title ?? pendingNote?.title ?? ""}&quot;
              {pendingList
                ? ` and its ${pendingList.todos.length} task${
                    pendingList.todos.length === 1 ? "" : "s"
                  }`
                : ""}{" "}
              will be moved to the trash and permanently deleted after 30 days.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPendingTrash(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={confirmMoveToTrash}
              >
                Move to trash
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}
