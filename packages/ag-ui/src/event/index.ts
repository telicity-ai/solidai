import type { ActivityEvent } from "./activity.js"
import type { PassthroughEvent } from "./custom.js"
import type { ReasoningEvent } from "./reasoning.js"
import type { RunEvent } from "./run.js"
import type { StateEvent } from "./state.js"
import type { SubagentEvent } from "./subagent.js"
import type { TextMessageEvent } from "./text.js"
import type { ToolCallEvent } from "./tool.js"

export type * from "./activity.js"
export type * from "./custom.js"
export type * from "./outcome.js"
export type * from "./reasoning.js"
export type * from "./run.js"
export type * from "./state.js"
export type * from "./subagent.js"
export type * from "./text.js"
export type * from "./tool.js"

/** AG-UI 1.0 events, structural subset of the frozen schema. */
export type AgUiEvent =
  | RunEvent
  | TextMessageEvent
  | ToolCallEvent
  | StateEvent
  | ActivityEvent
  | ReasoningEvent
  | SubagentEvent
  | PassthroughEvent

export type AgUiEventType = AgUiEvent["type"]

/** Event type string to event. */
export type EventByType = { [E in AgUiEvent as E["type"]]: E }
