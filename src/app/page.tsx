"use client"

import * as React from "react"
import { ListTodo, Plus } from "lucide-react"

import { TaskListCard } from "@/components/task-list-card"
import { TaskListView } from "@/components/task-list-view"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { addList, useTaskLists } from "@/lib/todo-store"
import { useClientMounted } from "@/lib/use-client-mounted"
import type { TaskList } from "@/lib/todo-store"

function todayLabel() {
  try {
    return new Date().toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  } catch {
    return ""
  }
}

function BoardView({
  lists,
  openId,
  setOpenId,
}: {
  lists: TaskList[]
  openId: string | null
  setOpenId: (id: string | null) => void
}) {
  const openList = openId
    ? (lists.find((l) => l.id === openId) ?? undefined)
    : undefined

  if (openList) {
    return (
      <main className="mx-auto w-full max-w-2xl min-h-0 flex-1 px-4 pb-4 pt-4 sm:px-6">
        <TaskListView key={openList.id} list={openList} onBack={() => setOpenId(null)} />
      </main>
    )
  }

  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-4 pb-4 pt-4 sm:px-6">
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
          {lists.map((list) => (
            <TaskListCard key={list.id} list={list} onOpen={setOpenId} />
          ))}
        </div>
      </div>
    </main>
  )
}

export default function Home() {
  const mounted = useClientMounted()
  const lists = useTaskLists()
  const [openId, setOpenId] = React.useState<string | null>(null)

  const startNewList = () => {
    setOpenId(addList("New tasks"))
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 pb-4 pt-2 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <ListTodo className="size-4" />
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-tight">Todo</h1>
            <span className="block text-xs text-muted-foreground">
              {mounted ? todayLabel() : "\u00A0"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={startNewList}>
            <Plus className="size-4" />
            <span className="hidden sm:inline">New task list</span>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <BoardView lists={lists} openId={openId} setOpenId={setOpenId} />

      <footer className="border-t border-border bg-secondary py-3 text-center text-xs text-secondary-foreground">
        A simple todo app
      </footer>
    </div>
  )
}
