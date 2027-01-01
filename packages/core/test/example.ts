import { type StepState, summarize } from "@solidai/core"

const states: StepState[] = ["done", "waiting"]
export const state = summarize(states)
