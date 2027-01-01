import type { AgUiUsage, Interrupt } from "./types.js"

export type RunOutcome =
  | {
      readonly type: "success"
      readonly pendingToolCallIds?: readonly string[]
    }
  | { readonly type: "interrupt"; readonly interrupts: readonly Interrupt[] }
  | { readonly type: "cancelled" }

export type SubagentOutcome =
  | { readonly type: "success" }
  | { readonly type: "suspended"; readonly interruptIds?: readonly string[] }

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

export interface TextMessageStartEvent {
  readonly subagentRunId?: string
  readonly type: "TEXT_MESSAGE_START"
  readonly messageId: string
  readonly role?: string
}

export interface TextMessageContentEvent {
  readonly subagentRunId?: string
  readonly type: "TEXT_MESSAGE_CONTENT"
  readonly messageId: string
  readonly delta: string
}

export interface TextMessageEndEvent {
  readonly subagentRunId?: string
  readonly type: "TEXT_MESSAGE_END"
  readonly messageId: string
}

export interface TextMessageChunkEvent {
  readonly subagentRunId?: string
  readonly type: "TEXT_MESSAGE_CHUNK"
  readonly messageId?: string
  readonly role?: string
  readonly delta?: string
}

export interface ToolCallStartEvent {
  readonly subagentRunId?: string
  readonly type: "TOOL_CALL_START"
  readonly toolCallId: string
  readonly toolCallName: string
  readonly parentMessageId?: string
  readonly timestamp?: number
}

export interface ToolCallArgsEvent {
  readonly subagentRunId?: string
  readonly type: "TOOL_CALL_ARGS"
  readonly toolCallId: string
  readonly delta: string
}

export interface ToolCallEndEvent {
  readonly subagentRunId?: string
  readonly type: "TOOL_CALL_END"
  readonly toolCallId: string
  readonly timestamp?: number
}

export interface ToolCallChunkEvent {
  readonly subagentRunId?: string
  readonly type: "TOOL_CALL_CHUNK"
  readonly toolCallId?: string
  readonly toolCallName?: string
  readonly delta?: string
  readonly timestamp?: number
}

export interface ToolCallResultEvent {
  readonly subagentRunId?: string
  readonly type: "TOOL_CALL_RESULT"
  readonly messageId: string
  readonly toolCallId: string
  /** Text, or the content parts of a multimodal result. */
  readonly content: string | readonly unknown[]
  readonly timestamp?: number
}

export interface StateSnapshotEvent {
  readonly type: "STATE_SNAPSHOT"
  readonly snapshot: unknown
}

export interface StateDeltaEvent {
  readonly type: "STATE_DELTA"
  readonly delta: readonly unknown[]
}

export interface MessagesSnapshotEvent {
  readonly type: "MESSAGES_SNAPSHOT"
  readonly messages: readonly unknown[]
}

export interface ActivitySnapshotEvent {
  readonly type: "ACTIVITY_SNAPSHOT"
  readonly messageId: string
  readonly activityType: string
  readonly content: unknown
}

export interface ActivityDeltaEvent {
  readonly type: "ACTIVITY_DELTA"
  readonly messageId: string
  readonly activityType: string
  readonly patch: readonly unknown[]
}

export interface ReasoningStartEvent {
  readonly subagentRunId?: string
  readonly type: "REASONING_START"
  readonly messageId: string
  readonly timestamp?: number
}

export interface ReasoningMessageStartEvent {
  readonly subagentRunId?: string
  readonly type: "REASONING_MESSAGE_START"
  readonly messageId: string
  readonly role?: string
  readonly timestamp?: number
}

export interface ReasoningMessageContentEvent {
  readonly subagentRunId?: string
  readonly type: "REASONING_MESSAGE_CONTENT"
  readonly messageId: string
  readonly delta: string
}

export interface ReasoningMessageEndEvent {
  readonly subagentRunId?: string
  readonly type: "REASONING_MESSAGE_END"
  readonly messageId: string
  readonly timestamp?: number
}

export interface ReasoningMessageChunkEvent {
  readonly subagentRunId?: string
  readonly type: "REASONING_MESSAGE_CHUNK"
  readonly messageId?: string
  readonly delta?: string
  readonly timestamp?: number
}

export interface ReasoningEndEvent {
  readonly subagentRunId?: string
  readonly type: "REASONING_END"
  readonly messageId: string
  readonly timestamp?: number
}

export interface ReasoningEncryptedValueEvent {
  readonly type: "REASONING_ENCRYPTED_VALUE"
  readonly subtype: string
  readonly entityId: string
  readonly encryptedValue: string
}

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

export interface RawEvent {
  readonly type: "RAW"
  readonly event: unknown
  readonly source?: string
}

export interface CustomEvent {
  readonly type: "CUSTOM"
  readonly name: string
  readonly value: unknown
}

/** AG-UI 1.0 events, structural subset of the frozen schema. */
export type AgUiEvent =
  | RunStartedEvent
  | RunFinishedEvent
  | RunErrorEvent
  | StepStartedEvent
  | StepFinishedEvent
  | TextMessageStartEvent
  | TextMessageContentEvent
  | TextMessageEndEvent
  | TextMessageChunkEvent
  | ToolCallStartEvent
  | ToolCallArgsEvent
  | ToolCallEndEvent
  | ToolCallChunkEvent
  | ToolCallResultEvent
  | StateSnapshotEvent
  | StateDeltaEvent
  | MessagesSnapshotEvent
  | ActivitySnapshotEvent
  | ActivityDeltaEvent
  | ReasoningStartEvent
  | ReasoningMessageStartEvent
  | ReasoningMessageContentEvent
  | ReasoningMessageEndEvent
  | ReasoningMessageChunkEvent
  | ReasoningEndEvent
  | ReasoningEncryptedValueEvent
  | SubagentStartedEvent
  | SubagentFinishedEvent
  | SubagentErrorEvent
  | RawEvent
  | CustomEvent

export type AgUiEventType = AgUiEvent["type"]

/** Event type string to event. */
export type EventByType = { [E in AgUiEvent as E["type"]]: E }
