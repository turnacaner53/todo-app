"use client"

import * as React from "react"

import { AppHeader } from "@/components/app-header"

function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <AppHeader />
      {children}
      <footer className="border-t border-border bg-secondary py-3 text-center text-xs text-secondary-foreground">
        A simple todo app
      </footer>
    </div>
  )
}

export { AppShell }
