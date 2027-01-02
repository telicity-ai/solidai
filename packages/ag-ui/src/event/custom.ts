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

export type PassthroughEvent = RawEvent | CustomEvent
