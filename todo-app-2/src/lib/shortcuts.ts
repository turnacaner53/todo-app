"use client"

import { useEffect } from "react"

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  )
}

export function useShortcuts({
  onPalette,
  onNewTodo,
  onSearch,
  onHelp,
}: {
  onPalette: () => void
  onNewTodo: () => void
  onSearch: () => void
  onHelp: () => void
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        onPalette()
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (isTypingTarget(event.target)) return
      if (event.key === "n") {
        event.preventDefault()
        onNewTodo()
      } else if (event.key === "/") {
        event.preventDefault()
        onSearch()
      } else if (event.key === "?") {
        event.preventDefault()
        onHelp()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onPalette, onNewTodo, onSearch, onHelp])
}