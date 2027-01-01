import { isSettled, type Step } from "@solidai/core"
import type {
  ToolCallArgsEvent,
  ToolCallChunkEvent,
  ToolCallEndEvent,
  ToolCallResultEvent,
  ToolCallStartEvent,
} from "../event/index.js"
import { forgetStep } from "../interrupts.js"
import {
  adopt,
  endItem,
  ensureStep,
  openId,
  switchTo,
  type ToolCall,
  type ViewState,
} from "../state.js"

function ensureCall(state: ViewState, id: string, owner?: string) {
  const step = ensureStep(state, id, "tool", id)
  adopt(state, step, owner)
  let call = state.calls.get(id)
  if (!call) {
    call = { name: id, args: "", runId: state.run?.id }
    state.calls.set(id, call)
  }
  return { step, call }
}

function nameCall(
  state: ViewState,
  step: Step,
  call: ToolCall,
  name: string,
): void {
  call.name = name
  step.kind = state.options.kind?.(name) ?? "tool"
}

/** Starts the call over: a reopened call sends its arguments again. */
function openCall(
  state: ViewState,
  id: string,
  name: string,
  owner?: string,
  timestamp?: number,
): void {
  const { step, call } = ensureCall(state, id, owner)
  nameCall(state, step, call, name)
  call.args = ""
  call.runId = state.run?.id
  call.ended = false
  call.result = false
  step.input = step.output = step.error = step.endedAt = undefined
  step.startedAt ??= timestamp
  // A refused call stays refused.
  if (isSettled(step.state) && step.request?.answer !== "denied")
    step.state = "running"
}

function appendArgs(step: Step, call: ToolCall, delta: string): void {
  call.args += delta
  try {
    step.input = JSON.parse(call.args)
  } catch {
    step.input = call.args
  }
}

export function toolCallStart(
  state: ViewState,
  event: ToolCallStartEvent,
): void {
  const { toolCallId: id, subagentRunId: owner, timestamp } = event
  switchTo(state, owner, { type: "tool", id }, timestamp)
  openCall(state, id, event.toolCallName, owner, timestamp)
}

export function toolCallArgs(state: ViewState, event: ToolCallArgsEvent): void {
  const { step, call } = ensureCall(
    state,
    event.toolCallId,
    event.subagentRunId,
  )
  appendArgs(step, call, event.delta)
}

export function toolCallEnd(state: ViewState, event: ToolCallEndEvent): void {
  // Only the arguments are complete. The call ends with its result.
  endItem(state, "tool", event.toolCallId)
  const call = state.calls.get(event.toolCallId)
  if (call) call.ended = true
}

export function toolCallChunk(
  state: ViewState,
  event: ToolCallChunkEvent,
): void {
  const { subagentRunId: owner, toolCallName: name, delta, timestamp } = event
  const id = event.toolCallId ?? openId(state, "tool", owner)
  if (!id) return
  switchTo(state, owner, { type: "tool", id, chunked: true }, timestamp)
  const known = state.calls.get(id)
  if (!known || (known.ended && name))
    openCall(state, id, name ?? id, owner, timestamp)
  const { step, call } = ensureCall(state, id, owner)
  if (name) nameCall(state, step, call, name)
  if (delta) appendArgs(step, call, delta)
}

export function toolCallResult(
  state: ViewState,
  event: ToolCallResultEvent,
): void {
  const { subagentRunId: owner, timestamp } = event
  switchTo(state, owner, undefined, timestamp)
  endItem(state, "tool", event.toolCallId)
  const { step, call } = ensureCall(state, event.toolCallId, owner)
  call.ended = call.result = true
  step.output = event.content
  step.endedAt = timestamp
  step.state = step.request?.answer === "denied" ? "stopped" : "done"
  forgetStep(state, step)
}
