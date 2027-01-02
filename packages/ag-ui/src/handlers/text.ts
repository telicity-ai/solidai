import type {
  TextMessageChunkEvent,
  TextMessageContentEvent,
  TextMessageEndEvent,
  TextMessageStartEvent,
} from "../event/index.js"
import {
  endItem,
  ensureMessage,
  openId,
  switchTo,
  type ViewState,
} from "../state.js"

/** True for a subagent's message, which is not part of the conversation. */
function isHidden(state: ViewState, id: string, owner?: string): boolean {
  if (owner) state.hidden.add(id)
  return state.hidden.has(id)
}

export function textMessageStart(
  state: ViewState,
  event: TextMessageStartEvent,
): void {
  const { messageId: id, subagentRunId: owner } = event
  switchTo(state, owner, { type: "text", id })
  if (!isHidden(state, id, owner)) ensureMessage(state, id, event.role)
}

export function textMessageContent(
  state: ViewState,
  event: TextMessageContentEvent,
): void {
  const { messageId: id, subagentRunId: owner } = event
  if (!isHidden(state, id, owner)) ensureMessage(state, id).text += event.delta
}

export function textMessageEnd(
  state: ViewState,
  event: TextMessageEndEvent,
): void {
  const { messageId: id, subagentRunId: owner } = event
  endItem(state, "text", id)
  if (!isHidden(state, id, owner)) ensureMessage(state, id).state = "done"
}

export function textMessageChunk(
  state: ViewState,
  event: TextMessageChunkEvent,
): void {
  const owner = event.subagentRunId
  const id = event.messageId ?? openId(state, "text", owner)
  if (!id) return
  switchTo(state, owner, { type: "text", id, chunked: true })
  if (!isHidden(state, id, owner))
    ensureMessage(state, id, event.role).text += event.delta ?? ""
}
