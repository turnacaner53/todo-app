"use client"

import { Progress } from "@ui-sdk/react/progress"

export function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <div className="flex items-center gap-2">
      <Progress
        aria-label={`${done} of ${total} tasks done`}
        value={total === 0 ? 0 : Math.round((done / total) * 100)}
        className="h-1.5 flex-1"
      />
      <span className="shrink-0 text-xs text-muted-foreground">
        {done}/{total}
      </span>
    </div>
  )
}