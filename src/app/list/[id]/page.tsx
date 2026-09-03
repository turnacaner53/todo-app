"use client"

import * as React from "react"
import { use } from "react"
import { useRouter } from "next/navigation"
import { ListTodo } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { ListSkeleton } from "@/components/skeletons"
import { TaskListView } from "@/components/task-list-view"
import { useClientMounted } from "@/lib/use-client-mounted"
import { useStoreHydrated, useTaskLists } from "@/lib/todo-store"

export default function TaskListPage({ params }: PageProps<"/list/[id]">) {
  const { id } = use(params)
  const router = useRouter()
  const mounted = useClientMounted()
  const hydrated = useStoreHydrated()
  const lists = useTaskLists()
  const list = lists.find((l) => l.id === id)

  React.useEffect(() => {
    if (mounted && hydrated && !list) router.replace("/")
  }, [mounted, hydrated, list, router])

  return (
    <AppShell>
      {list ? (
        <main className="mx-auto w-full max-w-2xl min-h-0 flex-1 px-4 pb-4 pt-4 sm:px-6">
          <TaskListView
            key={list.id}
            list={list}
            onBack={() => router.push("/")}
          />
        </main>
      ) : mounted && hydrated ? (
        <main className="flex min-h-0 flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <ListTodo className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">List not found</p>
          </div>
        </main>
      ) : (
        <main className="mx-auto w-full max-w-2xl min-h-0 flex-1 px-4 pb-4 pt-4 sm:px-6">
          <ListSkeleton />
        </main>
      )}
    </AppShell>
  )
}
