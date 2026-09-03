function ListSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card shadow-sm">
      <div className="space-y-4 border-b border-border p-5 sm:px-6">
        <div className="h-3 w-16 animate-pulse rounded bg-muted" />
        <div className="flex items-center justify-between gap-3">
          <div className="w-full space-y-2">
            <div className="h-5 w-40 animate-pulse rounded bg-muted" />
            <div className="h-3 w-56 max-w-full animate-pulse rounded bg-muted" />
          </div>
          <div className="h-5 w-12 shrink-0 animate-pulse rounded-full bg-muted" />
        </div>
        <div className="h-1.5 w-full animate-pulse rounded-full bg-muted" />
      </div>
      <div className="flex items-center gap-2 p-5 sm:px-6">
        <div className="h-8 flex-1 animate-pulse rounded-lg bg-muted" />
        <div className="h-8 w-16 shrink-0 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="space-y-3 border-t border-border p-5 sm:px-6">
        <div className="h-9 w-full animate-pulse rounded-lg bg-muted/70" />
        <div className="h-9 w-5/6 animate-pulse rounded-lg bg-muted/70" />
        <div className="h-9 w-4/6 animate-pulse rounded-lg bg-muted/70" />
      </div>
    </div>
  )
}

function NoteSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card shadow-sm">
      <div className="space-y-3 border-b border-border p-5 sm:px-6">
        <div className="h-3 w-12 animate-pulse rounded bg-muted" />
        <div className="h-6 w-52 max-w-full animate-pulse rounded bg-muted" />
      </div>
      <div className="flex items-center gap-1 border-b border-border px-5 py-2 sm:px-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="size-7 animate-pulse rounded-md bg-muted" />
        ))}
      </div>
      <div className="space-y-3 p-6">
        <div className="h-4 w-full animate-pulse rounded bg-muted/70" />
        <div className="h-4 w-11/12 animate-pulse rounded bg-muted/70" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-muted/70" />
      </div>
    </div>
  )
}

export { ListSkeleton, NoteSkeleton }
