import { isSettled, type Step, type StepRequest } from "@solidai/core"
import { adopt, ensureStep, type ViewState } from "./state.js"
import type { Interrupt } from "./types.js"

const stepsWaitingOn = (state: ViewState, id: string): Step[] =>
  [...state.waits].filter(([, ids]) => ids.has(id)).map(([step]) => step)

/** A step has one request slot: show the next open one, then the answer that decided it. */
function syncStep(state: ViewState, step: Step): void {
  const requests = [...(state.waits.get(step) ?? [])]
    .map((id) => state.requests.get(id))
    .filter((request): request is StepRequest => request !== undefined)
  const open = requests.find((r) => !r.answer)
  const denied = requests.find((r) => r.answer === "denied")
  const shown = open ?? denied ?? requests.at(-1)
  if (!shown) return
  step.request = { ...shown }
  step.state = open ? "waiting" : denied ? "stopped" : "queued"
}

export function waitFor(
  state: ViewState,
  step: Step,
  id: string,
  reason?: string,
): void {
  const request = state.requests.get(id) ?? { id }
  request.reason ??= reason
  state.requests.set(id, request)
  const ids = state.waits.get(step) ?? new Set()
  state.waits.set(step, ids.add(id))
  syncStep(state, step)
}

/** Queues the run once nothing is left to answer. */
function queueWhenAnswered(state: ViewState): void {
  if (state.run && state.run.state !== "waiting") return
  const waiting = [...state.steps.values()].filter((s) => s.state === "waiting")
  if (waiting.some((s) => state.waits.has(s))) return
  // Suspended without interrupt ids: nobody can answer these, the next run resumes them.
  for (const step of waiting) step.state = "queued"
  if (state.run) state.run.state = "queued"
}

export function openInterrupts(
  state: ViewState,
  interrupts: readonly Interrupt[],
): void {
  for (const interrupt of interrupts) {
    const { id, message, reason, toolCallId, subagentRunId } = interrupt
    // A suspended subagent may already ask for this id. Reuse its step.
    const steps = new Set(stepsWaitingOn(state, id))
    if (toolCallId) steps.add(ensureStep(state, toolCallId, "tool", toolCallId))
    else if (!steps.size)
      steps.add(
        ensureStep(
          state,
          `interrupt:${id}`,
          "approval",
          message ?? "Approval needed",
        ),
      )
    for (const step of steps) {
      // A suspended subagent asking for itself is not its own child.
      adopt(state, step, subagentRunId)
      waitFor(state, step, id, message ?? reason)
    }
  }
  // A subagent's request can be answered before the run reports it.
  state.interrupts = interrupts.filter(
    ({ id }) => !state.requests.get(id)?.answer,
  )
  queueWhenAnswered(state)
}

/** The step ended on its own, so its interrupts no longer need an answer. */
export function forgetStep(state: ViewState, step: Step): void {
  const ids = state.waits.get(step)
  if (!ids) return
  state.waits.delete(step)
  for (const id of ids) {
    if (stepsWaitingOn(state, id).length) continue
    state.requests.delete(id)
    state.interrupts = state.interrupts.filter((i) => i.id !== id)
  }
  queueWhenAnswered(state)
}

/** False when the id is unknown, already answered, or its run is over. */
export function answerInterrupt(
  state: ViewState,
  id: string,
  approved: boolean,
  note?: string,
): boolean {
  if (state.run && isSettled(state.run.state)) return false
  const request = state.requests.get(id)
  const steps = stepsWaitingOn(state, id)
  if (!request || request.answer || !steps.length) return false
  request.answer = approved ? "approved" : "denied"
  if (note) request.note = note
  for (const step of steps) syncStep(state, step)
  state.interrupts = state.interrupts.filter((i) => i.id !== id)
  queueWhenAnswered(state)
  return true
}
