import type {
  CustomEvent,
  MessagesSnapshotEvent,
  StateSnapshotEvent,
} from "../event/index.js"
import type { ViewState } from "../state.js"

export function stateSnapshot(
  state: ViewState,
  event: StateSnapshotEvent,
): void {
  state.shared = event.snapshot
}

interface SnapshotMessage {
  id?: string
  role?: string
  content?: unknown
  subagentRunId?: string
}

/** Text of a string or of the text parts. Undefined when there is none. */
function textOf(content: unknown): string | undefined {
  if (typeof content === "string") return content
  if (!Array.isArray(content)) return
  return content
    .map((part) => (part?.type === "text" ? part.text : ""))
    .join("")
}

// Tool, reasoning and activity messages are not conversation text.
const ROLES = new Set(["user", "assistant", "system", "developer"])

/** Replaces messages with the same id and appends the unseen ones. */
export function messagesSnapshot(
  state: ViewState,
  event: MessagesSnapshotEvent,
): void {
  for (const raw of event.messages as readonly SnapshotMessage[]) {
    const { id, role, subagentRunId } = raw
    if (!id || !role || !ROLES.has(role)) continue
    if (subagentRunId || state.hidden.has(id)) continue
    const text = textOf(raw.content)
    // An assistant message that only calls tools has no content.
    if (text === undefined) continue
    const message = state.messages.get(id)
    if (message) Object.assign(message, { role, text })
    else state.messages.set(id, { id, role, text, state: "done" })
  }
}

export function custom(state: ViewState, event: CustomEvent): void {
  state.options.onCustom?.(event.name, event.value)
}
