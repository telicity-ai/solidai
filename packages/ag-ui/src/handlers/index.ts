import type { AgUiEvent, AgUiEventType, EventByType } from "../event/index.js"
import type { ViewState } from "../state.js"
import {
  reasoningEnd,
  reasoningMessageChunk,
  reasoningMessageContent,
  reasoningMessageEnd,
  reasoningMessageStart,
  reasoningStart,
} from "./reasoning.js"
import { runError, runFinished, runStarted } from "./run.js"
import { custom, messagesSnapshot, stateSnapshot } from "./state.js"
import { subagentError, subagentFinished, subagentStarted } from "./subagent.js"
import {
  textMessageChunk,
  textMessageContent,
  textMessageEnd,
  textMessageStart,
} from "./text.js"
import {
  toolCallArgs,
  toolCallChunk,
  toolCallEnd,
  toolCallResult,
  toolCallStart,
} from "./tool.js"

type Handler<E extends AgUiEvent> = (state: ViewState, event: E) => void
type Handlers = { readonly [T in AgUiEventType]: Handler<EventByType[T]> }

const noop = () => {}

const Exec: Handlers = {
  RUN_STARTED: runStarted,
  RUN_FINISHED: runFinished,
  RUN_ERROR: runError,
  // Names a phase, not an operation. Tool calls and reasoning are the steps.
  STEP_STARTED: noop,
  STEP_FINISHED: noop,

  TEXT_MESSAGE_START: textMessageStart,
  TEXT_MESSAGE_CONTENT: textMessageContent,
  TEXT_MESSAGE_END: textMessageEnd,
  TEXT_MESSAGE_CHUNK: textMessageChunk,

  TOOL_CALL_START: toolCallStart,
  TOOL_CALL_ARGS: toolCallArgs,
  TOOL_CALL_END: toolCallEnd,
  TOOL_CALL_CHUNK: toolCallChunk,
  TOOL_CALL_RESULT: toolCallResult,

  REASONING_START: reasoningStart,
  REASONING_MESSAGE_START: reasoningMessageStart,
  REASONING_MESSAGE_CONTENT: reasoningMessageContent,
  REASONING_MESSAGE_CHUNK: reasoningMessageChunk,
  REASONING_MESSAGE_END: reasoningMessageEnd,
  REASONING_END: reasoningEnd,
  // Opaque to clients.
  REASONING_ENCRYPTED_VALUE: noop,

  SUBAGENT_STARTED: subagentStarted,
  SUBAGENT_FINISHED: subagentFinished,
  SUBAGENT_ERROR: subagentError,

  STATE_SNAPSHOT: stateSnapshot,
  // Needs a JSON Patch implementation. State only moves on snapshots.
  STATE_DELTA: noop,
  MESSAGES_SNAPSHOT: messagesSnapshot,
  // App-defined content with no matching step kind.
  ACTIVITY_SNAPSHOT: noop,
  ACTIVITY_DELTA: noop,
  // Provider passthrough.
  RAW: noop,
  CUSTOM: custom,
}

export function dispatch(state: ViewState, event: AgUiEvent): void {
  // TS cannot tie the looked-up handler to this event; `Handlers` checks each pair.
  // Undefined covers event types newer than this package.
  // hasOwn, not a plain lookup: "__proto__" must not reach Object.prototype.
  const run = Object.hasOwn(Exec, event.type)
    ? (Exec[event.type] as Handler<AgUiEvent>)
    : undefined
  run?.(state, event)
}
