import type { Step } from "@solidai/core"
import type {
  ReasoningEndEvent,
  ReasoningMessageChunkEvent,
  ReasoningMessageContentEvent,
  ReasoningMessageEndEvent,
  ReasoningMessageStartEvent,
  ReasoningStartEvent,
} from "../event/index.js"
import {
  adopt,
  endItem,
  ensureStep,
  finishReasoning,
  lane,
  openId,
  switchTo,
  type ViewState,
} from "../state.js"

function ensureReasoning(
  state: ViewState,
  id: string,
  owner?: string,
  timestamp?: number,
): Step {
  const step = ensureStep(state, `reasoning:${id}`, "reasoning", "Thinking")
  step.startedAt ??= timestamp
  adopt(state, step, owner)
  return step
}

/** One step per span. A message outside any span gets its own. */
function openMessage(
  state: ViewState,
  messageId: string,
  owner?: string,
  timestamp?: number,
): Step {
  let step = state.reasoning.get(messageId)
  if (step) return step
  const span = lane(state, owner).span
  step = ensureReasoning(state, span ?? messageId, owner, timestamp)
  state.reasoning.set(messageId, step)
  if (step.output) step.output = `${step.output}\n\n`
  return step
}

export function reasoningStart(
  state: ViewState,
  event: ReasoningStartEvent,
): void {
  const { messageId: id, subagentRunId: owner, timestamp } = event
  switchTo(state, owner, undefined, timestamp)
  lane(state, owner).span = id
  state.spans.add(ensureReasoning(state, id, owner, timestamp))
}

export function reasoningMessageStart(
  state: ViewState,
  event: ReasoningMessageStartEvent,
): void {
  const { messageId: id, subagentRunId: owner, timestamp } = event
  switchTo(state, owner, { type: "reasoning", id }, timestamp)
  openMessage(state, id, owner, timestamp)
}

function append(step: Step, delta: string | undefined): void {
  if (!delta) return
  step.output = `${typeof step.output === "string" ? step.output : ""}${delta}`
}

export function reasoningMessageContent(
  state: ViewState,
  event: ReasoningMessageContentEvent,
): void {
  const { messageId: id, subagentRunId: owner } = event
  append(openMessage(state, id, owner), event.delta)
}

export function reasoningMessageChunk(
  state: ViewState,
  event: ReasoningMessageChunkEvent,
): void {
  const { subagentRunId: owner, timestamp } = event
  const id = event.messageId ?? openId(state, "reasoning", owner)
  if (!id) return
  switchTo(state, owner, { type: "reasoning", id, chunked: true }, timestamp)
  append(openMessage(state, id, owner, timestamp), event.delta)
}

export function reasoningMessageEnd(
  state: ViewState,
  event: ReasoningMessageEndEvent,
): void {
  endItem(state, "reasoning", event.messageId)
  const step = state.reasoning.get(event.messageId)
  // Inside a span, more messages may follow.
  if (step && !state.spans.has(step))
    finishReasoning(step, "done", event.timestamp)
}

export function reasoningEnd(state: ViewState, event: ReasoningEndEvent): void {
  const { messageId: id, subagentRunId: owner, timestamp } = event
  switchTo(state, owner, undefined, timestamp)
  const open = lane(state, owner)
  if (open.span === id) open.span = undefined
  const step = state.steps.get(`reasoning:${id}`)
  if (!step) return
  state.spans.delete(step)
  finishReasoning(step, "done", timestamp)
}
