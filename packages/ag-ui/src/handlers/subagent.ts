import { isSettled, type Step } from "@solidai/core"
import type {
  SubagentErrorEvent,
  SubagentFinishedEvent,
  SubagentStartedEvent,
} from "../event/index.js"
import { forgetStep, waitFor } from "../interrupts.js"
import {
  adopt,
  ensureSubagent,
  finishReasoning,
  switchTo,
  type ViewState,
} from "../state.js"

/** Nothing under a failed subagent can still finish. */
function stopInside(state: ViewState, parent: Step, timestamp?: number): void {
  for (const [step, owner] of state.parents) {
    if (owner !== parent) continue
    if (!isSettled(step.state)) {
      step.state = "stopped"
      step.endedAt ??= timestamp
      forgetStep(state, step)
    }
    stopInside(state, step, timestamp)
  }
}

/** Closes what the subagent's chunks and reasoning left open. */
function closeLane(
  state: ViewState,
  runId: string,
  to: "done" | "stopped",
  timestamp?: number,
): void {
  switchTo(state, runId, undefined, timestamp)
  state.lanes.delete(runId)
  const parent = ensureSubagent(state, runId)
  for (const [step, owner] of state.parents)
    if (owner === parent && step.kind === "reasoning") {
      state.spans.delete(step)
      finishReasoning(step, to, timestamp)
    }
}

export function subagentStarted(
  state: ViewState,
  event: SubagentStartedEvent,
): void {
  const step = ensureSubagent(state, event.subagentRunId)
  step.title = event.name ?? "Subagent"
  step.startedAt ??= event.timestamp
  // A resumed subagent is working again.
  step.endedAt = undefined
  if (isSettled(step.state) && step.request?.answer !== "denied")
    step.state = "running"
  adopt(state, step, event.parentSubagentRunId)
}

export function subagentFinished(
  state: ViewState,
  event: SubagentFinishedEvent,
): void {
  closeLane(state, event.subagentRunId, "done", event.timestamp)
  const step = ensureSubagent(state, event.subagentRunId)
  if (event.outcome?.type === "suspended") {
    // Nobody can answer for a run that already ended.
    if (state.run && isSettled(state.run.state)) {
      step.state = "stopped"
      step.endedAt = event.timestamp
      forgetStep(state, step)
    } else {
      step.state = "waiting"
      for (const id of event.outcome.interruptIds ?? [])
        waitFor(state, step, id)
    }
  } else {
    step.state = "done"
    step.endedAt = event.timestamp
    forgetStep(state, step)
  }
}

export function subagentError(
  state: ViewState,
  event: SubagentErrorEvent,
): void {
  closeLane(state, event.subagentRunId, "stopped", event.timestamp)
  const step = ensureSubagent(state, event.subagentRunId)
  step.state = "failed"
  step.error = event.message
  step.endedAt = event.timestamp
  forgetStep(state, step)
  stopInside(state, step, event.timestamp)
}
