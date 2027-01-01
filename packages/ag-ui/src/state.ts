import {
  isSettled,
  type Run,
  type Step,
  type StepKind,
  type StepRequest,
  type StepState,
  type TokenUsage,
} from "@solidai/core"
import type { AgUiUsage, Interrupt, Message, ViewOptions } from "./types.js"

export interface ViewState {
  readonly options: ViewOptions
  readonly steps: Map<string, Step>
  readonly messages: Map<string, Message>
  readonly calls: Map<string, ToolCall>
  /** The subagent step each nested step belongs to. */
  readonly parents: Map<Step, Step>
  /** Open items per subagent. The root agent's key is "". */
  readonly lanes: Map<string, Lane>
  /** Reasoning step that holds each reasoning message. */
  readonly reasoning: Map<string, Step>
  /** Reasoning steps between REASONING_START and REASONING_END. */
  readonly spans: Set<Step>
  /** Ids of subagent messages, which stay out of `messages`. */
  readonly hidden: Set<string>
  /** This run's interrupts by id, answered ones included. */
  readonly requests: Map<string, StepRequest>
  /** Interrupt ids each step needs answered. Several steps can share one id. */
  readonly waits: Map<Step, Set<string>>
  interrupts: Interrupt[]
  run?: Run
  shared?: unknown
}

export interface ToolCall {
  name: string
  args: string
  /** The run that is executing the call. */
  runId?: string
  /** Its arguments or result are complete, so a new chunk reopens it. */
  ended?: boolean
  result?: boolean
}

export interface OpenItem {
  type: "text" | "reasoning" | "tool"
  id: string
  /** Opened by chunks. It has no end event, so we close it. */
  chunked?: boolean
}

export interface Lane {
  /** The item a chunk without an id continues. */
  open?: OpenItem
  /** Open reasoning span. */
  span?: string
}

export function createState(options: ViewOptions): ViewState {
  return {
    options,
    steps: new Map(),
    messages: new Map(),
    calls: new Map(),
    parents: new Map(),
    lanes: new Map(),
    reasoning: new Map(),
    spans: new Set(),
    hidden: new Set(),
    requests: new Map(),
    waits: new Map(),
    interrupts: [],
  }
}

export function ensureStep(
  state: ViewState,
  id: string,
  kind: StepKind,
  title: string,
): Step {
  let step = state.steps.get(id)
  if (!step) {
    step = { id, kind, state: "running", title }
    state.steps.set(id, step)
  }
  return step
}

/** The step of a subagent. Prefixed so it cannot collide with a tool call id. */
export function ensureSubagent(state: ViewState, runId: string): Step {
  return ensureStep(state, `subagent:${runId}`, "subagent", "Subagent")
}

/** Nests a step under a subagent, unless that would make a loop. */
export function adopt(state: ViewState, step: Step, subagentRunId?: string) {
  if (!subagentRunId) return
  const parent = ensureSubagent(state, subagentRunId)
  for (let at: Step | undefined = parent; at; at = state.parents.get(at))
    if (at === step) return
  state.parents.set(step, parent)
}

export function lane(state: ViewState, subagentRunId = ""): Lane {
  let found = state.lanes.get(subagentRunId)
  if (!found) {
    found = {}
    state.lanes.set(subagentRunId, found)
  }
  return found
}

export function finishReasoning(
  step: Step | undefined,
  to: StepState,
  timestamp?: number,
): void {
  if (step?.state !== "running") return
  step.state = to
  step.endedAt = timestamp
}

/** The id a chunk without one continues. */
export function openId(
  state: ViewState,
  type: OpenItem["type"],
  subagentRunId?: string,
): string | undefined {
  const { open } = lane(state, subagentRunId)
  return open?.type === type ? open.id : undefined
}

/** Makes `next` the lane's open item and closes a chunked one it replaces. */
export function switchTo(
  state: ViewState,
  subagentRunId: string | undefined,
  next?: OpenItem,
  timestamp?: number,
): void {
  const at = lane(state, subagentRunId)
  const { open } = at
  if (open && next && open.type === next.type && open.id === next.id) return
  at.open = next
  if (!open?.chunked) return
  if (open.type === "text") {
    const message = state.messages.get(open.id)
    if (message?.state === "running") message.state = "done"
  } else if (open.type === "reasoning") {
    const step = state.reasoning.get(open.id)
    if (step && !state.spans.has(step)) finishReasoning(step, "done", timestamp)
  }
}

/** An explicit end: nothing is left to continue. */
export function endItem(
  state: ViewState,
  type: OpenItem["type"],
  id: string,
): void {
  for (const at of state.lanes.values())
    if (at.open?.type === type && at.open.id === id) at.open = undefined
}

export function ensureMessage(
  state: ViewState,
  id: string,
  role = "assistant",
): Message {
  let message = state.messages.get(id)
  if (!message) {
    message = { id, role, text: "", state: "running" }
    state.messages.set(id, message)
  }
  return message
}

export function clearInterrupts(state: ViewState): void {
  state.interrupts = []
  state.requests.clear()
  state.waits.clear()
}

/** Messages and reasoning end with the run. Tool calls may still be waited on. */
export function closeOpen(
  state: ViewState,
  to: "done" | "stopped",
  timestamp?: number,
): void {
  for (const message of state.messages.values())
    if (message.state === "running") message.state = to
  for (const step of state.steps.values())
    if (step.kind === "reasoning") finishReasoning(step, to, timestamp)
  for (const call of state.calls.values()) call.ended = true
  state.lanes.clear()
  state.spans.clear()
}

/** Closes what the run left open, so an ended run asks for nothing. */
export function settle(
  state: ViewState,
  close: (step: Step) => StepState,
  timestamp?: number,
): void {
  for (const step of state.steps.values()) {
    if (isSettled(step.state)) continue
    step.state = close(step)
    if (isSettled(step.state)) step.endedAt ??= timestamp
  }
  clearInterrupts(state)
}

export function addUsage(
  state: ViewState,
  usage: readonly AgUiUsage[] = [],
): void {
  if (!state.run || !usage.length) return
  const total: TokenUsage = state.run.usage ?? { input: 0, output: 0 }
  for (const u of usage) {
    total.input += u.inputTokens ?? 0
    total.output += u.outputTokens ?? 0
    if (u.cachedInputTokens)
      total.cached = (total.cached ?? 0) + u.cachedInputTokens
    if (u.reasoningTokens)
      total.reasoning = (total.reasoning ?? 0) + u.reasoningTokens
  }
  state.run.usage = total
}
