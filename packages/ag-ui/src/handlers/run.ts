import { isSettled } from "@solidai/core"
import type {
  RunErrorEvent,
  RunFinishedEvent,
  RunStartedEvent,
} from "../event/index.js"
import { openInterrupts } from "../interrupts.js"
import {
  addUsage,
  clearInterrupts,
  closeOpen,
  settle,
  type ViewState,
} from "../state.js"

/** True when the subagent that made the call has already ended. */
function insideEnded(state: ViewState, id: string): boolean {
  let at = state.steps.get(id)
  while (at) {
    at = state.parents.get(at)
    if (at && isSettled(at.state)) return true
  }
  return false
}

export function runStarted(state: ViewState, event: RunStartedEvent): void {
  state.run = {
    id: event.runId,
    title: event.runId,
    state: "running",
    startedAt: event.timestamp,
  }
  // The new run replaces what the last one asked, even if it was answered elsewhere.
  clearInterrupts(state)
  state.lanes.clear()
  for (const step of state.steps.values())
    if (step.state === "queued" || step.state === "waiting") {
      step.state = "running"
      step.endedAt = undefined
      const call = state.calls.get(step.id)
      if (call) call.runId = event.runId
    }
}

export function runFinished(state: ViewState, event: RunFinishedEvent): void {
  // A late finish must not revive a run that already ended.
  if (state.run && isSettled(state.run.state)) return
  addUsage(state, event.usage)
  const { run } = state
  const outcome = event.outcome ?? { type: "success" }
  const at = event.timestamp
  if (run) run.endedAt = at
  if (outcome.type === "interrupt") {
    closeOpen(state, "done", at)
    if (run) run.state = "waiting"
    openInterrupts(state, outcome.interrupts)
  } else if (outcome.type === "cancelled") {
    closeOpen(state, "stopped", at)
    if (run) run.state = "stopped"
    settle(state, () => "stopped", at)
  } else {
    closeOpen(state, "done", at)
    if (run) run.state = "done"
    // A missing list does not mean nothing is pending: derive it from the stream.
    const pending = new Set(
      outcome.pendingToolCallIds ??
        [...state.calls]
          .filter(
            ([id, call]) =>
              call.runId === run?.id &&
              !call.result &&
              // One still asking for approval never started.
              state.steps.get(id)?.state === "running" &&
              !insideEnded(state, id),
          )
          .map(([id]) => id),
    )
    settle(
      state,
      (step) => {
        // Pending means still working, not still waiting for an answer.
        if (pending.has(step.id))
          return step.state === "waiting" ? "running" : step.state
        // No event reports an approval's result. The answer is the result.
        return step.id.startsWith("interrupt:") &&
          step.request?.answer === "approved"
          ? "done"
          : "stopped"
      },
      at,
    )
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
  closeOpen(state, "stopped", event.timestamp)
  settle(state, () => "stopped", event.timestamp)
}
