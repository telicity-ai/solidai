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

export type ReasoningEvent =
  | ReasoningStartEvent
  | ReasoningMessageStartEvent
  | ReasoningMessageContentEvent
  | ReasoningMessageEndEvent
  | ReasoningMessageChunkEvent
  | ReasoningEndEvent
  | ReasoningEncryptedValueEvent
