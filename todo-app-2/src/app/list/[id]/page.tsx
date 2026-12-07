import { ListPageClient } from "@/components/list-page-client"

export default async function ListPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <ListPageClient listId={id} />
}