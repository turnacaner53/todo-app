import type { Note, SearchHit, TaskList } from "./types"

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
}

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;|&lt;|&gt;|&quot;|&#39;/g, (m) => ENTITIES[m] ?? m)
    .replace(/\s+/g, " ")
    .trim()
}

export function searchAll(
  lists: TaskList[],
  notes: Note[],
  query: string
): SearchHit[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const hits: SearchHit[] = []
  for (const list of lists) {
    if (list.title.toLowerCase().includes(q)) {
      hits.push({ kind: "list", id: list.id, title: list.title })
    }
    for (const todo of list.todos) {
      if (todo.title.toLowerCase().includes(q)) {
        hits.push({
          kind: "task",
          id: todo.id,
          listId: list.id,
          title: todo.title,
          subtitle: list.title,
        })
      }
    }
  }
  for (const note of notes) {
    const body = stripHtml(note.content)
    if (note.title.toLowerCase().includes(q) || body.toLowerCase().includes(q)) {
      hits.push({ kind: "note", id: note.id, title: note.title })
    }
  }
  return hits
}