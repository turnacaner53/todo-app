"use client"

import { useTheme } from "next-themes"
import { useRouter } from "next/navigation"
import {
  ListTodo,
  Moon,
  Plus,
  Search,
  StickyNote,
  Sun,
  Trash2,
} from "lucide-react"

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandList,
  CommandSeparator,
} from "@ui-sdk/react/command"
import { Dialog, DialogContent, DialogTitle } from "@ui-sdk/react/dialog"

import { createList, createNote, useLists, useNotes } from "@/lib/store"

const ITEM_CLASS =
  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground data-highlighted:bg-muted"

const ICON_CLASS = "text-muted-foreground [&_svg]:size-4"

const LABEL_CLASS =
  "px-2.5 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground"

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const lists = useLists()
  const notes = useNotes()

  const run = (value: string) => {
    onOpenChange(false)
    if (value === "action:new-list") {
      router.push(`/list/${createList("Untitled list")}`)
    } else if (value === "action:new-note") {
      router.push(`/note/${createNote("Untitled note")}`)
    } else if (value === "action:toggle-theme") {
      setTheme(resolvedTheme === "dark" ? "light" : "dark")
    } else if (value === "action:trash") {
      router.push("/trash")
    } else if (value.startsWith("list:")) {
      router.push(`/list/${value.slice(5)}`)
    } else if (value.startsWith("note:")) {
      router.push(`/note/${value.slice(5)}`)
    } else if (value.startsWith("task:")) {
      const listId = value.slice(5).split("|")[0]
      router.push(`/list/${listId}`)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mx-auto mt-[12vh] flex w-[calc(100%-2rem)] max-w-xl flex-col overflow-hidden rounded-xl border border-border bg-popover p-0 text-popover-foreground shadow-2xl">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Command
          onAction={run}
          className="flex w-full max-h-[70vh] flex-col bg-transparent"
        >
          <div className="flex items-center gap-2.5 border-b border-border px-4">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <CommandInput
              aria-label="Search commands and items"
              placeholder="Type a command or search…"
              className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <CommandEmpty className="px-4 py-10 text-center text-sm text-muted-foreground">
            No results.
          </CommandEmpty>
          <CommandList className="min-h-0 flex-1 overflow-y-auto p-1.5">
            <CommandGroup>
              <CommandGroupLabel className={LABEL_CLASS}>
                Actions
              </CommandGroupLabel>
              <CommandItem value="action:new-list" className={ITEM_CLASS}>
                <CommandItemIcon className={ICON_CLASS}>
                  <Plus />
                </CommandItemIcon>
                New list
              </CommandItem>
              <CommandItem value="action:new-note" className={ITEM_CLASS}>
                <CommandItemIcon className={ICON_CLASS}>
                  <StickyNote />
                </CommandItemIcon>
                New note
              </CommandItem>
              <CommandItem value="action:toggle-theme" className={ITEM_CLASS}>
                <CommandItemIcon className={ICON_CLASS}>
                  {resolvedTheme === "dark" ? <Sun /> : <Moon />}
                </CommandItemIcon>
                Toggle theme
              </CommandItem>
              <CommandItem value="action:trash" className={ITEM_CLASS}>
                <CommandItemIcon className={ICON_CLASS}>
                  <Trash2 />
                </CommandItemIcon>
                Open trash
              </CommandItem>
            </CommandGroup>
            <CommandSeparator className="my-1 h-px bg-border" />
            {lists.length > 0 && (
              <CommandGroup>
                <CommandGroupLabel className={LABEL_CLASS}>Lists</CommandGroupLabel>
                {lists.map((list) => (
                  <CommandItem
                    key={list.id}
                    value={`list:${list.id}`}
                    className={ITEM_CLASS}
                  >
                    <CommandItemIcon className={ICON_CLASS}>
                      <ListTodo />
                    </CommandItemIcon>
                    <span className="truncate">{list.title}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {notes.length > 0 && (
              <CommandGroup>
                <CommandGroupLabel className={LABEL_CLASS}>Notes</CommandGroupLabel>
                {notes.map((note) => (
                  <CommandItem
                    key={note.id}
                    value={`note:${note.id}`}
                    className={ITEM_CLASS}
                  >
                    <CommandItemIcon className={ICON_CLASS}>
                      <StickyNote />
                    </CommandItemIcon>
                    <span className="truncate">{note.title}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {lists.some((l) => l.todos.length > 0) && (
              <CommandGroup>
                <CommandGroupLabel className={LABEL_CLASS}>Tasks</CommandGroupLabel>
                {lists.flatMap((list) =>
                  list.todos.map((todo) => (
                    <CommandItem
                      key={todo.id}
                      value={`task:${list.id}|${todo.id}`}
                      className={ITEM_CLASS}
                    >
                      <CommandItemIcon className={ICON_CLASS}>
                        <ListTodo />
                      </CommandItemIcon>
                      <span className="truncate">{todo.title}</span>
                      <span className="ml-auto truncate text-xs text-muted-foreground">
                        {list.title}
                      </span>
                    </CommandItem>
                  ))
                )}
              </CommandGroup>
            )}
          </CommandList>
          <div className="flex items-center gap-4 border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border bg-muted px-1">↑↓</kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border bg-muted px-1">↵</kbd>
              select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border bg-muted px-1">esc</kbd>
              close
            </span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  )
}