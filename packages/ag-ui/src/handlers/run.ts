import { isSettled } from "@solidh/core"
import type {
  RunErrorEvent,
  RunFinishedEvent,
  RunStartedEvent,
} from "../events.js"
import { openInterrupts } from "../interrupts.js"
import { addUsage, clearInterrupts, settle, type ViewState } from "../state.js"

export function runStarted(state: ViewState, event: RunStartedEvent): void {
  state.run = {
    id: event.runId,
    title: event.runId,
    state: "running",
    startedAt: event.timestamp,
  }
  // The new run replaces what the last one asked, even if it was answered elsewhere.
  clearInterrupts(state)
  for (const step of state.steps.values())
    if (step.state === "queued" || step.state === "waiting")
      step.state = "running"
}

export function runFinished(state: ViewState, event: RunFinishedEvent): void {
  // A late finish must not revive a run that already ended.
  if (state.run && isSettled(state.run.state)) return
  addUsage(state, event.usage)
  const { run } = state
  const outcome = event.outcome ?? { type: "success" }
  if (run) run.endedAt = event.timestamp
  if (outcome.type === "interrupt") {
    if (run) run.state = "waiting"
    openInterrupts(state, outcome.interrupts)
  } else if (outcome.type === "cancelled") {
    if (run) run.state = "stopped"
    settle(state, () => "stopped")
  } else {
    if (run) run.state = "done"
    const pending = new Set(outcome.pendingToolCallIds)
    settle(state, (step) => {
      // Pending means still working, not still waiting for an answer.
      if (pending.has(step.id))
        return step.state === "waiting" ? "running" : step.state
      // No event reports an approval's result. The answer is the result.
      return step.kind === "approval" && step.request?.answer === "approved"
        ? "done"
        : "stopped"
    })
  }
}

export function runError(state: ViewState, event: RunErrorEvent): void {
  if (state.run && isSettled(state.run.state)) return
  addUsage(state, event.usage)
  if (state.run) {
    state.run.state = "failed"
    state.run.detail = event.message
    state.run.endedAt = event.timestamp
  }
  settle(state, () => "stopped")
}
