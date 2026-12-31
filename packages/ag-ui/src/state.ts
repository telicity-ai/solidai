import {
  isSettled,
  type Run,
  type Step,
  type StepKind,
  type StepRequest,
  type StepState,
  type TokenUsage,
} from "@solidh/core"
import type { AgUiUsage, Interrupt, Message, ViewOptions } from "./types.js"

export interface ViewState {
  readonly options: ViewOptions
  readonly steps: Map<string, Step>
  readonly messages: Map<string, Message>
  /** Raw argument text per tool call, kept until it parses. */
  readonly args: Map<string, string>
  /** This run's interrupts by id, answered ones included. */
  readonly requests: Map<string, StepRequest>
  /** Interrupt ids each step needs answered. Several steps can share one id. */
  readonly waits: Map<Step, Set<string>>
  interrupts: Interrupt[]
  run?: Run
  shared?: unknown
  lastTextId?: string
  lastReasoningId?: string
}

export function createState(options: ViewOptions): ViewState {
  return {
    options,
    steps: new Map(),
    messages: new Map(),
    args: new Map(),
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

/** Closes what the run left open, so an ended run asks for nothing. */
export function settle(
  state: ViewState,
  close: (step: Step) => StepState,
): void {
  for (const step of state.steps.values())
    if (!isSettled(step.state)) step.state = close(step)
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
