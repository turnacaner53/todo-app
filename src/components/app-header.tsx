"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ListTodo, Plus, StickyNote } from "lucide-react"

import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { addList, addNote } from "@/lib/todo-store"
import { useClientMounted } from "@/lib/use-client-mounted"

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

function AppHeader() {
  const mounted = useClientMounted()
  const router = useRouter()

  const startNewList = () => {
    router.push(`/list/${addList("New tasks")}`)
  }

  const startNewNote = () => {
    router.push(`/note/${addNote("New note")}`)
  }

  return (
    <header className="header-surface flex items-center justify-between gap-3 border-b border-primary-foreground/20 bg-primary px-4 pb-4 pt-2 text-primary-foreground shadow-sm sm:px-6">
      <div className="flex items-center gap-3">
        <div className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-background to-background/85 text-foreground shadow-sm ring-1 ring-black/5">
          <ListTodo className="size-4" />
        </div>
        <div>
          <h1 className="text-lg font-semibold leading-tight">Todo</h1>
          <span className="block text-xs text-primary-foreground/60">
            {mounted ? todayLabel() : "\u00A0"}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="secondary" onClick={startNewList}>
          <Plus className="size-4" />
          <span className="hidden sm:inline">New task list</span>
        </Button>
        <Button variant="secondary" onClick={startNewNote}>
          <StickyNote className="size-4" />
          <span className="hidden sm:inline">New note</span>
        </Button>
        <ThemeToggle />
      </div>
    </header>
  )
}

export { AppHeader }
