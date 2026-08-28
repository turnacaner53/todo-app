"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Trash2, Undo2, X } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { TaskListCard } from "@/components/task-list-card"
import { Button } from "@/components/ui/button"
import {
  emptyListTrash,
  moveList,
  moveListToTrash,
  purgeTrashList,
  restoreTrashList,
  trashDaysLeft,
  useListTrash,
  useTaskLists,
} from "@/lib/todo-store"
import type { TaskList } from "@/lib/todo-store"

export default function Home() {
  const router = useRouter()
  const lists = useTaskLists()

  const [draggingId, setDraggingId] = React.useState<string | null>(null)
  const [trashHover, setTrashHover] = React.useState(false)
  const [trashOpen, setTrashOpen] = React.useState(false)
  const [pendingTrash, setPendingTrash] = React.useState<TaskList | null>(null)
  const trashPopupRef = React.useRef<HTMLDivElement>(null)
  const trash = useListTrash()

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

  const handleDropOnList = (targetId: string, placeAfter: boolean) => {
    if (!draggingId) return
    moveList(draggingId, targetId, placeAfter)
    setDraggingId(null)
  }

  const handleDropOnTrash = () => {
    setTrashHover(false)
    if (!draggingId) return
    const list = lists.find((l) => l.id === draggingId)
    setDraggingId(null)
    if (list) setPendingTrash(list)
  }

  const confirmMoveToTrash = () => {
    if (pendingTrash) moveListToTrash(pendingTrash.id)
    setPendingTrash(null)
  }

  return (
    <AppShell>
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-5xl px-4 pb-4 pt-4 sm:px-6">
          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
            {lists.map((list) => (
              <TaskListCard
                key={list.id}
                list={list}
                isDragging={draggingId === list.id}
                onOpen={(id) => router.push(`/list/${id}`)}
                onDragStart={(id) => setDraggingId(id)}
                onDragEnd={() => {
                  setDraggingId(null)
                  setTrashHover(false)
                }}
                onDropOn={handleDropOnList}
              />
            ))}
          </div>
        </div>
      </main>

      <div
        ref={trashPopupRef}
        className="fixed right-5 bottom-16 z-40 flex flex-col items-end"
      >
        {trashOpen && (
          <div className="mb-2 w-80 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-md">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">
                Trash · {trash.length} list{trash.length === 1 ? "" : "s"}
              </p>
              {trash.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={emptyListTrash}
                >
                  Empty trash
                </Button>
              )}
            </div>
            {trash.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                Task lists you drop here will appear for 30 days
              </p>
            ) : (
              <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto">
                {trash.map((item) => (
                  <li
                    key={`${item.id}-${item.deletedAt}`}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-muted-foreground line-through">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground/70">
                        {item.todos.length} task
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
                      className="hover:text-destructive"
                      onClick={() => purgeTrashList(item.id)}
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
            if (!draggingId) return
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
            className={`size-6 ${trashHover ? "text-destructive" : ""}`}
          />
          {trash.length > 0 && (
            <span className="absolute -top-1 -right-1 flex min-w-4.5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-semibold text-white">
              {trash.length}
            </span>
          )}
        </Button>
      </div>

      {pendingTrash && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPendingTrash(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold">Move list to trash?</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              &quot;{pendingTrash.title}&quot; and its {pendingTrash.todos.length}{" "}
              task{pendingTrash.todos.length === 1 ? "" : "s"} will be moved to
              the trash and permanently deleted after 30 days.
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
