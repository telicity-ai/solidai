import type { Step } from "@solidai/core"
import type { AgUiEvent } from "./event/index.js"
import { dispatch } from "./handlers/index.js"
import { answerInterrupt } from "./interrupts.js"
import { createState, type ViewState } from "./state.js"
import type { ResumeEntry, View, ViewOptions } from "./types.js"

/** Nests subagent steps and words the titles from each step's latest input. */
function tree(state: ViewState): Step[] {
  const { title } = state.options
  const copies = new Map<Step, Step>()
  for (const step of state.steps.values()) {
    const copy = { ...step }
    const call = state.calls.get(step.id)
    if (call)
      copy.title = title?.(call.name, step.input, step.state) ?? call.name
    else if (step.kind === "reasoning")
      copy.title = step.state === "running" ? "Thinking" : "Thought"
    copies.set(step, copy)
  }
  const roots: Step[] = []
  for (const [step, copy] of copies) {
    const owner = state.parents.get(step)
    const parent = owner && copies.get(owner)
    if (!parent) roots.push(copy)
    else {
      parent.steps ??= []
      parent.steps.push(copy)
    }
  }
  return roots
}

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
      steps: tree(state),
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
