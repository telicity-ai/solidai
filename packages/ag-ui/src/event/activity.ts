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

export type ActivityEvent = ActivitySnapshotEvent | ActivityDeltaEvent
