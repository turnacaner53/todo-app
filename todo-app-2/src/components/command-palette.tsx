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

import {
  createList,
  createNote,
  useLists,
  useNotes,
} from "@/lib/store"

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
      <DialogContent className="mx-auto mt-24 w-[calc(100%-2rem)] max-w-lg overflow-hidden p-0">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Command onAction={run}>
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <CommandInput
              aria-label="Search commands and items"
              placeholder="Type a command or search…"
              className="h-11 flex-1 bg-transparent text-sm outline-none"
            />
          </div>
          <CommandEmpty className="px-3 py-6 text-center text-sm text-muted-foreground">
            No results.
          </CommandEmpty>
          <CommandList className="max-h-80 overflow-y-auto p-1">
            <CommandGroup>
              <CommandGroupLabel>Actions</CommandGroupLabel>
              <CommandItem value="action:new-list">
                <CommandItemIcon>
                  <Plus />
                </CommandItemIcon>
                New list
              </CommandItem>
              <CommandItem value="action:new-note">
                <CommandItemIcon>
                  <StickyNote />
                </CommandItemIcon>
                New note
              </CommandItem>
              <CommandItem value="action:toggle-theme">
                <CommandItemIcon>
                  {resolvedTheme === "dark" ? <Sun /> : <Moon />}
                </CommandItemIcon>
                Toggle theme
              </CommandItem>
              <CommandItem value="action:trash">
                <CommandItemIcon>
                  <Trash2 />
                </CommandItemIcon>
                Open trash
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
            {lists.length > 0 && (
              <CommandGroup>
                <CommandGroupLabel>Lists</CommandGroupLabel>
                {lists.map((list) => (
                  <CommandItem key={list.id} value={`list:${list.id}`}>
                    <CommandItemIcon>
                      <ListTodo />
                    </CommandItemIcon>
                    {list.title}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {notes.length > 0 && (
              <CommandGroup>
                <CommandGroupLabel>Notes</CommandGroupLabel>
                {notes.map((note) => (
                  <CommandItem key={note.id} value={`note:${note.id}`}>
                    <CommandItemIcon>
                      <StickyNote />
                    </CommandItemIcon>
                    {note.title}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {lists.some((l) => l.todos.length > 0) && (
              <CommandGroup>
                <CommandGroupLabel>Tasks</CommandGroupLabel>
                {lists.flatMap((list) =>
                  list.todos.map((todo) => (
                    <CommandItem
                      key={todo.id}
                      value={`task:${list.id}|${todo.id}`}
                    >
                      <CommandItemIcon>
                        <ListTodo />
                      </CommandItemIcon>
                      {todo.title}
                    </CommandItem>
                  ))
                )}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}