import type { ComponentProps } from "@solidjs/web"
import type { Step } from "@solidual/core"
import type { ClassValue } from "clsx"
import { createMemo, createSignal, For, omit, Show } from "solid-js"
import {
  TraceContent,
  TraceHeader,
  TraceItem,
  type TraceItemProps,
} from "~/registry/agent/trace"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
export type ToolProps = Omit<TraceItemProps, "state"> & {
  step: Step
  showAllLabel?: string
}
export function Tool(props: ToolProps) {
  return (
    <TraceItem
      data-slot="tool"
      state={props.step.state}
      {...omit(props, "step", "children", "showAllLabel")}
    >
      <TraceHeader
        expandable={
          !!props.step.error ||
          props.step.input !== undefined ||
          props.step.output !== undefined ||
          "children" in props
        }
        detail={props.step.detail}
      >
        {props.step.title}
      </TraceHeader>
      <TraceContent class="space-y-3">
        <Show when={props.step.error}>
          <ToolError>{props.step.error}</ToolError>
        </Show>
        {props.children}
        <Show when={props.step.input !== undefined}>
          <ToolInput
            value={props.step.input}
            showAllLabel={props.showAllLabel}
          />
        </Show>
        <Show when={props.step.output !== undefined}>
          <ToolOutput
            value={props.step.output}
            showAllLabel={props.showAllLabel}
          />
        </Show>
      </TraceContent>
    </TraceItem>
  )
}
type Div = ComponentProps<"div">
type ValueProps = Omit<Div, "children"> & {
  value: unknown
  showAllLabel?: string
}
function serialize(value: unknown) {
  if (typeof value === "string") return value
  try {
    return JSON.stringify(value, null, 2) ?? ""
  } catch {
    return "Unavailable"
  }
}
function Value(props: { text: string; label?: string; mono: boolean }) {
  const [all, setAll] = createSignal(false)
  const preview = createMemo(() => {
    const start = props.text.slice(0, 10241)
    const bytes = new TextEncoder().encode(start)
    return bytes.length > 10240
      ? new TextDecoder().decode(bytes.subarray(0, 10240), { stream: true })
      : undefined
  })
  return (
    <>
      <div
        class={cn(
          "whitespace-pre-wrap wrap-anywhere",
          props.mono && "font-mono text-[13px]",
        )}
      >
        {all() ? props.text : (preview() ?? props.text)}
      </div>
      <Show when={!all() && preview() !== undefined}>
        <Button variant="outline" onClick={() => setAll(true)}>
          {props.label ?? "Show all"}
        </Button>
      </Show>
    </>
  )
}
export function ToolInput(props: ValueProps) {
  const text = createMemo(() => serialize(props.value))
  const fields = createMemo(() => {
    const v = props.value
    if (!v || typeof v !== "object" || Array.isArray(v) || text().length > 3000)
      return
    const entries = Object.entries(v)
    if (
      entries.length &&
      entries.every(
        ([k, x]) =>
          k.length <= 80 &&
          (x === null || typeof x !== "object") &&
          String(x).length <= 80,
      )
    )
      return entries
  })
  return (
    <div
      data-slot="tool-input"
      class={cn("min-w-0", props.class as ClassValue)}
      {...omit(props, "class", "value", "showAllLabel")}
    >
      <Show
        when={fields()}
        fallback={<Value text={text()} mono label={props.showAllLabel} />}
      >
        <dl class="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2 wrap-anywhere">
          <For each={fields()} keyed={false}>
            {(entry) => (
              <>
                <dt>{entry()[0]}</dt>
                <dd class="font-mono text-[13px]">{String(entry()[1])}</dd>
              </>
            )}
          </For>
        </dl>
      </Show>
    </div>
  )
}
export function ToolOutput(props: ValueProps) {
  const text = createMemo(() => serialize(props.value))
  return (
    <div
      data-slot="tool-output"
      class={cn("min-w-0", props.class as ClassValue)}
      {...omit(props, "class", "value", "showAllLabel")}
    >
      <Value
        text={text()}
        mono={typeof props.value !== "string"}
        label={props.showAllLabel}
      />
    </div>
  )
}
export function ToolError(props: Div) {
  return (
    <div
      data-slot="tool-error"
      class={cn("whitespace-pre-wrap wrap-anywhere", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
