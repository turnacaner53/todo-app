"use client"

import { Dialog, DialogClose, DialogContent, DialogTitle } from "@ui-sdk/react/dialog"

const SHORTCUTS: [string, string][] = [
  ["Ctrl/⌘ K", "Open command palette"],
  ["N", "New task (list page: focus add; elsewhere: most recent list)"],
  ["/", "Focus search"],
  ["?", "Show this help"],
  ["Esc", "Close palette, search or dialog"],
]

export function HelpDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mx-auto max-w-md p-6">
        <DialogTitle>Keyboard shortcuts</DialogTitle>
        <ul className="mt-4 space-y-2">
          {SHORTCUTS.map(([keys, description]) => (
            <li key={keys} className="flex items-center justify-between gap-4">
              <span className="text-sm text-muted-foreground">{description}</span>
              <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 text-xs">
                {keys}
              </kbd>
            </li>
          ))}
        </ul>
        <DialogClose className="mt-4 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground">
          Close
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}