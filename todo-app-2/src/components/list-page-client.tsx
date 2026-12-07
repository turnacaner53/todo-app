"use client"

import { TaskListView } from "@/components/task-list-view"

export function ListPageClient({ listId }: { listId: string }) {
  return <TaskListView listId={listId} />
}