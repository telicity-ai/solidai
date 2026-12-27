import { type StepState, summarize } from "@solidual/core"

const states: StepState[] = ["done", "waiting"]
export const state = summarize(states)
