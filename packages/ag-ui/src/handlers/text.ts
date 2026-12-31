import type {
  TextMessageChunkEvent,
  TextMessageContentEvent,
  TextMessageEndEvent,
  TextMessageStartEvent,
} from "../events.js"
import { ensureMessage, type ViewState } from "../state.js"

export function textMessageStart(
  state: ViewState,
  event: TextMessageStartEvent,
): void {
  state.lastTextId = event.messageId
  ensureMessage(state, event.messageId, event.role)
}

export function textMessageContent(
  state: ViewState,
  event: TextMessageContentEvent,
): void {
  ensureMessage(state, event.messageId).text += event.delta
}

export function textMessageEnd(
  state: ViewState,
  event: TextMessageEndEvent,
): void {
  ensureMessage(state, event.messageId).state = "done"
}

export function textMessageChunk(
  state: ViewState,
  event: TextMessageChunkEvent,
): void {
  const id = event.messageId ?? state.lastTextId
  if (!id) return
  state.lastTextId = id
  ensureMessage(state, id, event.role).text += event.delta ?? ""
}
