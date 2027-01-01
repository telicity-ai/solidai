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

export type StateEvent =
  StateSnapshotEvent | StateDeltaEvent | MessagesSnapshotEvent
