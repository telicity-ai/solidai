import type { Step } from "@solidh/core"
import type { AgUiEvent } from "./events.js"
import { dispatch } from "./handlers/index.js"
import { answerInterrupt } from "./interrupts.js"
import { createState } from "./state.js"
import type { ResumeEntry, View, ViewOptions } from "./types.js"

export function createView(options: ViewOptions = {}) {
  const state = createState(options)

  function apply(event: AgUiEvent): void {
    dispatch(state, event)
  }

  /** Answer an interrupt. Returns the resume entry for the next run, or undefined when unknown, already answered, or the run is over. */
  function respond(
    id: string,
    approved: boolean,
    reason?: string,
  ): ResumeEntry | undefined {
    return answerInterrupt(state, id, approved, reason)
      ? toResume(id, approved, reason)
      : undefined
  }

  function snapshot(): View {
    return structuredClone({
      run: state.run,
      steps: [...state.steps.values()],
      messages: [...state.messages.values()],
      state: state.shared,
      interrupts: state.interrupts,
    })
  }

  return { apply, respond, snapshot }
}

export type AgUiView = ReturnType<typeof createView>

export function toSteps(
  events: readonly AgUiEvent[],
  options?: ViewOptions,
): Step[] {
  const view = createView(options)
  for (const event of events) view.apply(event)
  return view.snapshot().steps
}

/** Resume entry answering an interrupt. Payload shape is this adapter's convention. */
export function toResume(
  interruptId: string,
  approved: boolean,
  reason?: string,
): ResumeEntry {
  return {
    interruptId,
    status: "resolved",
    payload: { approved, ...(reason ? { reason } : {}) },
  }
}
