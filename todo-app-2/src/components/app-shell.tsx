"use client"

import { Suspense, useCallback, useState } from "react"
import { usePathname } from "next/navigation"
import { HelpCircle, Search } from "lucide-react"
import { OverlayHost } from "@ui-sdk/react/overlays"

import { CommandPalette } from "@/components/command-palette"
import { HelpDialog } from "@/components/help-dialog"
import { Sidebar } from "@/components/sidebar"
import { TopbarSearch } from "@/components/topbar-search"
import { UndoToast } from "@/components/undo-toast"
import { addTodo, useLists, useStoreError } from "@/lib/store"
import { useShortcuts } from "@/lib/shortcuts"
import "@/lib/agent"

function ShortcutWiring({
  onPalette,
  onSearch,
  onHelp,
}: {
  onPalette: () => void
  onSearch: () => void
  onHelp: () => void
}) {
  const pathname = usePathname()
  const lists = useLists()
  const onNewTodo = useCallback(() => {
    if (/^\/list\/.+/.test(pathname)) {
      window.dispatchEvent(new Event("todo:new-todo"))
      return
    }
    const target = [...lists].sort((a, b) => b.createdAt - a.createdAt)[0]
    if (target) addTodo(target.id, "New task")
  }, [pathname, lists])
  useShortcuts({ onPalette, onNewTodo, onSearch, onHelp })
  return null
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const storeError = useStoreError()

  const onPalette = useCallback(() => setPaletteOpen((v) => !v), [])
  const onSearch = useCallback(() => {
    window.dispatchEvent(new Event("todo:focus-search"))
  }, [])
  const onHelp = useCallback(() => setHelpOpen((v) => !v), [])

  return (
    <div className="flex h-dvh">
      {storeError && (
        <div
          role="alert"
          className="fixed left-1/2 top-2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-lg border border-danger bg-card px-4 py-2 text-sm"
        >
          <span>Storage failed to load: {storeError}</span>
          <button
            type="button"
            onClick={() => location.reload()}
            className="rounded-md bg-accent px-2 py-1 text-xs font-medium text-accent-foreground"
          >
            Reload
          </button>
        </div>
      )}
      <Suspense fallback={null}>
        <Sidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-border bg-card px-4 py-2">
          <TopbarSearch />
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              aria-label="Open command palette"
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Search className="size-3.5" />
              <kbd className="rounded border border-border bg-muted px-1">
                Ctrl K
              </kbd>
            </button>
            <button
              type="button"
              aria-label="Keyboard shortcuts help"
              onClick={() => setHelpOpen(true)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <HelpCircle className="size-4" />
            </button>
          </div>
        </header>
        <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
      </div>
      <Suspense fallback={null}>
        <ShortcutWiring onPalette={onPalette} onSearch={onSearch} onHelp={onHelp} />
      </Suspense>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      <HelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
      <UndoToast />
      <OverlayHost />
    </div>
  )
}