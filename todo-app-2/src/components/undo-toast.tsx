"use client"

import { Toast, ToastAction, ToastRegion, ToastTitle } from "@ui-sdk/react/toast"

export function UndoToast() {
  return (
    <div className="fixed bottom-4 right-4 z-50 w-80">
      <ToastRegion>
        {() => (
          <Toast className="mb-2 flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-lg">
            <ToastTitle className="flex-1 text-sm" />
            <ToastAction className="rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground" />
          </Toast>
        )}
      </ToastRegion>
    </div>
  )
}