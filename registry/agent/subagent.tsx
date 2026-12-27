import { type Step, summarize } from "@solidual/core"
import { createMemo, omit, Show } from "solid-js"
import {
  createDuration,
  Trace,
  TraceContent,
  TraceHeader,
  TraceItem,
  type TraceItemProps,
  type TraceProps,
} from "~/registry/agent/trace"
export type SubagentProps = Omit<TraceItemProps, "children" | "state"> & {
  step: Step
  onOpen?: (id: string) => void
  /** Draws nested steps, so a request inside can be answered. */
  renderStep?: TraceProps["renderStep"]
  waitingLabel?: string
}
function waiting(step: Step): boolean {
  return step.state === "waiting" || !!step.steps?.some(waiting)
}
export function Subagent(props: SubagentProps) {
  const state = createMemo(() =>
    summarize([
      props.step.state,
      ...(props.step.steps?.some(waiting) ? ["waiting" as const] : []),
    ]),
  )
  const time = createDuration(() => props.step)
  return (
    <TraceItem
      data-slot="subagent"
      state={state()}
      onOpenChange={(value) => {
        props.onOpenChange?.(value)
        if (value) props.onOpen?.(props.step.id)
      }}
      {...omit(
        props,
        "step",
        "onOpen",
        "onOpenChange",
        "renderStep",
        "waitingLabel",
      )}
    >
      <TraceHeader
        expandable={!!(props.step.steps?.length || props.step.error)}
        detail={time()}
      >
        {state() === "waiting" && props.step.state !== "waiting"
          ? `${props.waitingLabel ?? "Waiting for you"} · `
          : ""}
        {props.step.title}
      </TraceHeader>
      <TraceContent>
        <Show when={props.step.error}>{props.step.error}</Show>
        <Trace steps={props.step.steps} renderStep={props.renderStep} />
      </TraceContent>
    </TraceItem>
  )
}
