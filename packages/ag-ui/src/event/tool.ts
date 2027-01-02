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

export type ToolCallEvent =
  | ToolCallStartEvent
  | ToolCallArgsEvent
  | ToolCallEndEvent
  | ToolCallChunkEvent
  | ToolCallResultEvent
