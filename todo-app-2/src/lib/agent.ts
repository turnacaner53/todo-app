import { createAgent } from "@ui-sdk/react/agent"

// UI SDK agent bridge: reads component state and calls component actions.
// In dev it is exposed on window so a console agent (or an assistant) can
// drive the page: window.uiAgent.snapshot(), then act on a component.
export const agent = createAgent()

if (
  typeof window !== "undefined" &&
  process.env.NODE_ENV === "development"
) {
  ;(window as unknown as { uiAgent?: typeof agent }).uiAgent = agent
}