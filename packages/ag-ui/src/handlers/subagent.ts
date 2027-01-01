import { isSettled } from "@solidai/core"
import type {
  SubagentErrorEvent,
  SubagentFinishedEvent,
  SubagentStartedEvent,
} from "../events.js"
import { forgetStep, waitFor } from "../interrupts.js"
import {
  adopt,
  closeChunk,
  ensureSubagent,
  finishReasoning,
  type ViewState,
} from "../state.js"

/** Closes what the subagent's chunks and reasoning left open. */
function closeLane(
  state: ViewState,
  runId: string,
  to: "done" | "stopped",
  timestamp?: number,
): void {
  closeChunk(state, runId, undefined, timestamp)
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
  step.startedAt = event.timestamp
  adopt(state, step, event.parentSubagentRunId)
}

export function subagentFinished(
  state: ViewState,
  event: SubagentFinishedEvent,
): void {
  closeLane(state, event.subagentRunId, "done", event.timestamp)
  const step = ensureSubagent(state, event.subagentRunId)
  step.endedAt = event.timestamp
  if (event.outcome?.type === "suspended") {
    // Nobody can answer for a run that already ended.
    if (state.run && isSettled(state.run.state)) {
      step.state = "stopped"
      forgetStep(state, step)
    } else {
      step.state = "waiting"
      for (const id of event.outcome.interruptIds ?? [])
        waitFor(state, step, id)
    }
  } else {
    step.state = "done"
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
}
