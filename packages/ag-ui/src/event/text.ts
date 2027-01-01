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

export type TextMessageEvent =
  | TextMessageStartEvent
  | TextMessageContentEvent
  | TextMessageEndEvent
  | TextMessageChunkEvent
