import type { Step } from "@solidh/core"
import type {
  ReasoningEndEvent,
  ReasoningMessageChunkEvent,
  ReasoningMessageContentEvent,
  ReasoningMessageEndEvent,
  ReasoningMessageStartEvent,
  ReasoningStartEvent,
} from "../events.js"
import { ensureStep, type ViewState } from "../state.js"

const stepId = (messageId: string) => `reasoning:${messageId}`

const ensureReasoning = (state: ViewState, messageId: string): Step =>
  ensureStep(state, stepId(messageId), "reasoning", "Thinking")

/** The block and the message inside it share an id, so either may open the step. */
export function reasoningStart(
  state: ViewState,
  event: ReasoningStartEvent | ReasoningMessageStartEvent,
): void {
  state.lastReasoningId = event.messageId
  ensureReasoning(state, event.messageId).startedAt ??= event.timestamp
}

export function reasoningMessageContent(
  state: ViewState,
  event: ReasoningMessageContentEvent | ReasoningMessageChunkEvent,
): void {
  const id = event.messageId ?? state.lastReasoningId
  if (!id || !event.delta) return
  const step = ensureReasoning(state, id)
  step.output = `${typeof step.output === "string" ? step.output : ""}${event.delta}`
}

export function reasoningEnd(
  state: ViewState,
  event: ReasoningEndEvent | ReasoningMessageEndEvent,
): void {
  const step = state.steps.get(stepId(event.messageId))
  if (step?.state !== "running") return
  step.state = "done"
  step.title = "Thought"
  step.endedAt = event.timestamp
}
