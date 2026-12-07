"use client"

import { useTheme } from "next-themes"
import { Moon, Sun } from "lucide-react"

import { Toggle } from "@ui-sdk/react/toggle"

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <Toggle
      aria-label="Toggle light or dark theme"
      className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground data-pressed:bg-muted"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Sun className="size-4 dark:hidden" />
      <Moon className="hidden size-4 dark:block" />
    </Toggle>
  )
}