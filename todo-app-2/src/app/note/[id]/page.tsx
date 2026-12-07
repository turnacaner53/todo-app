import { NotePageClient } from "@/components/note-page-client"

export default async function NotePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <NotePageClient noteId={id} />
}