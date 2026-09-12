"use client"

import * as React from "react"

import { AppHeader } from "@/components/app-header"

function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <AppHeader />
      {children}
    </div>
  )
}

export { AppShell }
