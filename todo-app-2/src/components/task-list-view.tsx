"use client"

import { useEffect, useRef, useState } from "react"
import { Trash2 } from "lucide-react"

import { Tabs, TabsList, TabsTab } from "@ui-sdk/react/tabs"

import { listTintStyle } from "@/lib/colors"
import {
  addTodo,
  clearCompletedTodos,
  deleteListToTrash,
  renameList,
  restoreTodos,
  restoreTrashedList,
  setListColor,
  setTodosOrder,
  useLists,
  useStoreHydrated,
} from "@/lib/store"
import { offerUndo } from "@/lib/undo"
import { ColorPicker } from "@/components/color-picker"
import { ProgressBar } from "@/components/progress-bar"
import { SortableList } from "@/components/sortable-list"
import { TodoItem } from "@/components/todo-item"

type Filter = "all" | "active" | "done"

export function TaskListView({ listId }: { listId: string }) {
  const hydrated = useStoreHydrated()
  const lists = useLists()
  const list = lists.find((l) => l.id === listId)
  const [filter, setFilter] = useState<Filter>("all")
  const [title, setTitle] = useState("")
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState("")
  const addRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const focusAdd = () => addRef.current?.focus()
    window.addEventListener("todo:new-todo", focusAdd)
    return () => window.removeEventListener("todo:new-todo", focusAdd)
  }, [])

  if (!hydrated) {
    return <div className="p-8 text-sm text-muted-foreground">Loading…</div>
  }
  if (!list) {
    return (
      <div className="p-8 text-sm text-muted-foreground">
        This list no longer exists.
      </div>
    )
  }

  const startOfToday = (() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d.getTime()
  })()
  const done = list.todos.filter((t) => t.completed).length
  const visible = list.todos.filter((t) =>
    filter === "all" ? true : filter === "active" ? !t.completed : t.completed
  )

  const commitTitle = () => {
    setEditingTitle(false)
    const value = titleDraft.trim()
    if (value && value !== list.title) renameList(list.id, value)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-8">
      <header
        className="space-y-3 rounded-lg border border-border bg-card p-4"
        style={listTintStyle(list.color, 8)}
      >
        <div className="flex items-center gap-2">
          {editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitTitle()
                if (e.key === "Escape") setEditingTitle(false)
              }}
              aria-label="List title"
              className="min-w-0 flex-1 rounded-md bg-transparent px-1 text-xl font-semibold outline-none ring-1 ring-accent"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setTitleDraft(list.title)
                setEditingTitle(true)
              }}
              className="min-w-0 flex-1 truncate text-left text-xl font-semibold"
            >
              {list.title}
            </button>
          )}
          <ColorPicker
            value={list.color}
            onChange={(color) => setListColor(list.id, color)}
          />
          <button
            type="button"
            aria-label="Delete list"
            onClick={() => {
              const trashId = deleteListToTrash(list.id)
              if (trashId)
                offerUndo("List moved to trash", () => restoreTrashedList(trashId))
            }}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-danger"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
        <ProgressBar done={done} total={list.todos.length} />
        <div className="flex items-center justify-between gap-2">
          <Tabs
            value={filter}
            onValueChange={(value) => setFilter((value as Filter | null) ?? "all")}
          >
            <TabsList className="flex gap-1 rounded-lg bg-muted p-1">
              <TabsTab
                value="all"
                className="rounded-md px-2.5 py-1 text-xs data-[state=active]:bg-card"
              >
                All
              </TabsTab>
              <TabsTab
                value="active"
                className="rounded-md px-2.5 py-1 text-xs data-[state=active]:bg-card"
              >
                Active
              </TabsTab>
              <TabsTab
                value="done"
                className="rounded-md px-2.5 py-1 text-xs data-[state=active]:bg-card"
              >
                Done
              </TabsTab>
            </TabsList>
          </Tabs>
          <button
            type="button"
            disabled={done === 0}
            onClick={() => {
              const removed = list.todos.filter((t) => t.completed)
              clearCompletedTodos(list.id)
              offerUndo(
                `Cleared ${removed.length} completed task${
                  removed.length === 1 ? "" : "s"
                }`,
                () => restoreTodos(list.id, removed)
              )
            }}
            className="rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
          >
            Clear completed
          </button>
        </div>
      </header>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const value = title.trim()
          if (!value) return
          addTodo(list.id, value)
          setTitle("")
        }}
      >
        <input
          ref={addRef}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task…"
          className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <button
          type="submit"
          disabled={!title.trim()}
          className="h-9 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground disabled:opacity-50"
        >
          Add
        </button>
      </form>

      {visible.length === 0 ? (
        <p className="px-2 text-sm text-muted-foreground">
          {filter === "done"
            ? "Nothing completed yet."
            : filter === "active"
              ? "Nothing active. Nice."
              : "No tasks yet."}
        </p>
      ) : filter === "all" ? (
        <SortableList
          value={visible.map((t) => t.id)}
          onOrderChange={(ids) => setTodosOrder(list.id, ids)}
          className="space-y-0.5"
          renderItem={(id) => {
            const todo = visible.find((t) => t.id === id)
            if (!todo) return null
            return (
              <TodoItem
                listId={list.id}
                todo={todo}
                overdue={
                  todo.dueDate !== null &&
                  !todo.completed &&
                  todo.dueDate < startOfToday
                }
              />
            )
          }}
        />
      ) : (
        <div className="space-y-0.5">
          {visible.map((todo) => (
            <TodoItem
              key={todo.id}
              listId={list.id}
              todo={todo}
              overdue={
                todo.dueDate !== null &&
                !todo.completed &&
                todo.dueDate < startOfToday
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}