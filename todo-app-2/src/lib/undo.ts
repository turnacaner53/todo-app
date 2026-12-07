import { toast } from "@ui-sdk/react/toast"

// Destructive actions call this with a callback that puts the state back.
export function offerUndo(message: string, onUndo: () => void) {
  toast(message, {
    action: { label: "Undo", onAction: onUndo },
  })
}