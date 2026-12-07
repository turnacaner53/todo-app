"use client"

import type { ReactNode } from "react"
import { createParts } from "@ui-sdk/react/primitive"

import { sortableList } from "@/lib/sortable-list"

const parts = createParts(sortableList, { root: "div", item: "div" })

const SortableRoot = parts.Root
const SortableItem = parts.Item

export function SortableList({
  value,
  onOrderChange,
  className,
  renderItem,
}: {
  value: string[]
  onOrderChange: (ids: string[]) => void
  className?: string
  renderItem: (id: string) => ReactNode
}) {
  return (
    <SortableRoot
      value={value}
      onOrderChange={onOrderChange}
      className={className}
    >
      {({ order }: { order: string[] }) =>
        order.map((id) => (
          <SortableItem key={id} value={id}>
            {renderItem(id)}
          </SortableItem>
        ))
      }
    </SortableRoot>
  )
}