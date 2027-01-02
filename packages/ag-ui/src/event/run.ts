import type { AgUiUsage, Interrupt } from "../types.js"
import type { Cancelled, Interrupted, Success } from "./outcome.js"

export interface RunSuccess {
  readonly type: Success
  readonly pendingToolCallIds?: readonly string[]
}

export interface RunInterrupted {
  readonly type: Interrupted
  readonly interrupts: readonly Interrupt[]
}

export interface RunCancelled {
  readonly type: Cancelled
}

export type RunOutcome = RunSuccess | RunInterrupted | RunCancelled

export interface RunStartedEvent {
  readonly type: "RUN_STARTED"
  readonly threadId: string
  readonly runId: string
  readonly timestamp?: number
}

export interface RunFinishedEvent {
  readonly type: "RUN_FINISHED"
  readonly threadId: string
  readonly runId: string
  /** Missing means success. */
  readonly outcome?: RunOutcome
  readonly usage?: readonly AgUiUsage[]
  readonly timestamp?: number
}

export interface RunErrorEvent {
  readonly type: "RUN_ERROR"
  readonly message: string
  readonly code?: string
  readonly usage?: readonly AgUiUsage[]
  readonly timestamp?: number
}

export interface StepStartedEvent {
  readonly type: "STEP_STARTED"
  readonly stepName: string
  readonly timestamp?: number
}

export interface StepFinishedEvent {
  readonly type: "STEP_FINISHED"
  readonly stepName: string
  readonly timestamp?: number
}

export type RunEvent =
  | RunStartedEvent
  | RunFinishedEvent
  | RunErrorEvent
  | StepStartedEvent
  | StepFinishedEvent
