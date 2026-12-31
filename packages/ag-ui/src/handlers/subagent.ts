import { isSettled } from "@solidh/core"
import type {
  SubagentErrorEvent,
  SubagentFinishedEvent,
  SubagentStartedEvent,
} from "../events.js"
import { forgetStep, waitFor } from "../interrupts.js"
import { ensureStep, type ViewState } from "../state.js"

export function subagentStarted(
  state: ViewState,
  event: SubagentStartedEvent,
): void {
  const title = event.name ?? "Subagent"
  const step = ensureStep(state, event.subagentRunId, "subagent", title)
  step.startedAt = event.timestamp
}

export function subagentFinished(
  state: ViewState,
  event: SubagentFinishedEvent,
): void {
  const step = ensureStep(state, event.subagentRunId, "subagent", "Subagent")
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
  const step = ensureStep(state, event.subagentRunId, "subagent", "Subagent")
  step.state = "failed"
  step.error = event.message
  step.endedAt = event.timestamp
  forgetStep(state, step)
}
