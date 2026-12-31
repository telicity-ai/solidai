import type { CustomEvent, StateSnapshotEvent } from "../events.js"
import type { ViewState } from "../state.js"

export function stateSnapshot(
  state: ViewState,
  event: StateSnapshotEvent,
): void {
  state.shared = event.snapshot
}

export function custom(state: ViewState, event: CustomEvent): void {
  state.options.onCustom?.(event.name, event.value)
}
