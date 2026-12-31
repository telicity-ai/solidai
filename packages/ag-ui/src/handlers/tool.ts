import type {
  ToolCallArgsEvent,
  ToolCallChunkEvent,
  ToolCallEndEvent,
  ToolCallResultEvent,
  ToolCallStartEvent,
} from "../events.js"
import { forgetStep } from "../interrupts.js"
import { ensureStep, type ViewState } from "../state.js"

function openCall(
  state: ViewState,
  id: string,
  name: string,
  timestamp?: number,
): void {
  const { kind, title } = state.options
  const step = ensureStep(state, id, kind?.(name) ?? "tool", name)
  step.title = title?.(name, step.input, step.state) ?? name
  step.startedAt ??= timestamp
}

function appendArgs(state: ViewState, id: string, delta: string): void {
  const raw = (state.args.get(id) ?? "") + delta
  state.args.set(id, raw)
  const step = ensureStep(state, id, "tool", id)
  try {
    step.input = JSON.parse(raw)
  } catch {
    step.input = raw
  }
}

export function toolCallStart(
  state: ViewState,
  event: ToolCallStartEvent,
): void {
  openCall(state, event.toolCallId, event.toolCallName, event.timestamp)
}

export function toolCallArgs(state: ViewState, event: ToolCallArgsEvent): void {
  appendArgs(state, event.toolCallId, event.delta)
}

export function toolCallEnd(state: ViewState, event: ToolCallEndEvent): void {
  const step = state.steps.get(event.toolCallId)
  if (step) step.endedAt = event.timestamp
}

export function toolCallChunk(
  state: ViewState,
  event: ToolCallChunkEvent,
): void {
  const { toolCallId: id, toolCallName, delta, timestamp } = event
  if (!id) return
  openCall(state, id, toolCallName ?? id, timestamp)
  if (delta) appendArgs(state, id, delta)
}

export function toolCallResult(
  state: ViewState,
  event: ToolCallResultEvent,
): void {
  const step = ensureStep(state, event.toolCallId, "tool", event.toolCallId)
  step.output = event.content
  step.state = "done"
  forgetStep(state, step)
}
