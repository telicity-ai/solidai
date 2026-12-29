import { type StepState, summarize } from "@solidh/core"

const states: StepState[] = ["done", "waiting"]
export const state = summarize(states)
