import type { Success, Suspended } from "./outcome.js"

export interface SubagentSuccess {
  readonly type: Success
}

export interface SubagentSuspended {
  readonly type: Suspended
  readonly interruptIds?: readonly string[]
}

export type SubagentOutcome = SubagentSuccess | SubagentSuspended

export interface SubagentStartedEvent {
  readonly type: "SUBAGENT_STARTED"
  readonly subagentRunId: string
  readonly name?: string
  readonly parentToolCallId?: string
  readonly parentSubagentRunId?: string
  readonly timestamp?: number
}

export interface SubagentFinishedEvent {
  readonly type: "SUBAGENT_FINISHED"
  readonly subagentRunId: string
  /** Missing means success. */
  readonly outcome?: SubagentOutcome
  readonly timestamp?: number
}

export interface SubagentErrorEvent {
  readonly type: "SUBAGENT_ERROR"
  readonly subagentRunId: string
  readonly message: string
  readonly timestamp?: number
}

export type SubagentEvent =
  SubagentStartedEvent | SubagentFinishedEvent | SubagentErrorEvent
