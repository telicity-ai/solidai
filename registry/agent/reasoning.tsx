import type { StepState } from "@solidual/core"
import { omit, onSettled } from "solid-js"
import {
  createDuration,
  TraceContent,
  TraceHeader,
  TraceItem,
  type TraceItemProps,
} from "~/registry/agent/trace"
import { stickToBottom } from "~/registry/lib/stick-to-bottom"

export type ReasoningProps = Omit<TraceItemProps, "children"> & {
  state: StepState
  text?: string
  startedAt?: number
  endedAt?: number
  label?: string
}
export function Reasoning(props: ReasoningProps) {
  let view!: HTMLDivElement
  onSettled(() => stickToBottom(view))
  const duration = createDuration(() => props)
  const title = () =>
    props.label ??
    {
      running: "Thinking",
      queued: "Queued",
      waiting: "Waiting for you",
      stopped: "Stopped",
      failed: "Reasoning failed",
      done: duration() ? `Thought for ${duration()}` : "Thought",
    }[props.state]
  return (
    <TraceItem
      data-slot="reasoning"
      {...omit(props, "text", "startedAt", "endedAt", "label")}
    >
      <TraceHeader
        expandable={!!props.text}
        detail={props.state === "running" ? duration() : undefined}
      >
        {title()}
      </TraceHeader>
      <TraceContent>
        <div
          ref={view}
          tabindex={props.state === "running" && props.text ? 0 : undefined}
          class={
            props.state === "running"
              ? "max-h-48 overflow-y-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
              : undefined
          }
        >
          <div class="whitespace-pre-wrap">{props.text}</div>
        </div>
      </TraceContent>
    </TraceItem>
  )
}
