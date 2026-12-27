import type { ComponentProps } from "@solidjs/web"
import { formatDuration, type Step, type StepState } from "@solidual/core"
import type { ClassValue } from "clsx"
import { ChevronRight } from "lucide"
import {
  type Accessor,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  type Element,
  For,
  omit,
  Show,
  untrack,
  useContext,
} from "solid-js"
import { StateIcon } from "~/registry/agent/state-icon"
import { cn } from "~/registry/lib/cn"
import { Icon } from "~/registry/ui/icon"

type Div = ComponentProps<"div">
type Span = ComponentProps<"span">
export type TraceProps = Div & {
  steps?: readonly Step[]
  renderStep?: (step: Accessor<Step>) => Element
}
const Depth = createContext(0)
export function Trace(props: TraceProps) {
  return (
    <div
      data-slot="trace"
      class={cn("grid min-w-0 gap-2.5 text-sm", props.class as ClassValue)}
      {...omit(props, "steps", "renderStep", "children", "class")}
    >
      {props.children ?? (
        <For each={props.steps} keyed={(s) => s.id}>
          {(step) =>
            untrack(() => props.renderStep?.(step)) ?? (
              <TraceStep step={step()} renderStep={props.renderStep} />
            )
          }
        </For>
      )}
    </div>
  )
}
export function TraceStep(props: {
  step: Step
  renderStep?: TraceProps["renderStep"]
}) {
  return (
    <TraceItem state={props.step.state}>
      <TraceHeader
        expandable={!!(props.step.error || props.step.steps?.length)}
        detail={props.step.detail}
      >
        {props.step.title}
      </TraceHeader>
      <TraceContent>
        <Show when={props.step.error}>
          <div class="whitespace-pre-wrap">{props.step.error}</div>
        </Show>
        <Show when={props.step.steps?.length}>
          <Trace steps={props.step.steps} renderStep={props.renderStep} />
        </Show>
      </TraceContent>
    </TraceItem>
  )
}
const Item = createContext<{
  id: string
  state: Accessor<StepState>
  open: Accessor<boolean>
  toggle: () => void
}>()
export type TraceItemProps = Div & {
  state?: StepState
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}
export function TraceItem(props: TraceItemProps) {
  const [manual, setManual] = createSignal<boolean>()
  const state = () => props.state ?? "done"
  const open = () =>
    props.open ??
    manual() ??
    props.defaultOpen ??
    (state() === "failed" || state() === "waiting")
  function toggle() {
    const next = !open()
    setManual(next)
    props.onOpenChange?.(next)
  }
  return (
    <Item value={{ id: createUniqueId(), state, open, toggle }}>
      <div
        data-slot="trace-item"
        data-state={state()}
        class={cn("min-w-0 text-sm", props.class as ClassValue)}
        {...omit(
          props,
          "class",
          "state",
          "open",
          "defaultOpen",
          "onOpenChange",
        )}
      />
    </Item>
  )
}
export function TraceTrigger(props: ComponentProps<"button">) {
  const ctx = useContext(Item)
  return (
    <button
      type="button"
      data-slot="trace-trigger"
      data-state={ctx.state()}
      aria-expanded={ctx.open() ? "true" : "false"}
      aria-controls={ctx.id}
      class={cn(
        "relative -my-1.5 flex min-h-8 w-full items-center gap-2 text-left after:absolute after:inset-x-0 after:-inset-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "children", "class", "onClick")}
      onClick={(e) => {
        ctx.toggle()
        if (typeof props.onClick === "function") props.onClick(e)
      }}
    >
      {props.children}
      <Icon
        icon={ChevronRight}
        class={cn(
          "size-3 text-muted-foreground motion-safe:transition-transform",
          ctx.open() && "rotate-90",
        )}
      />
    </button>
  )
}
export function TraceContent(props: Div) {
  const ctx = useContext(Item),
    depth = useContext(Depth)
  return (
    <Depth value={depth + 1}>
      <div
        id={ctx.id}
        hidden={!ctx.open()}
        data-slot="trace-content"
        data-state={ctx.state()}
        class={cn(
          "pt-2.5 wrap-anywhere text-muted-foreground empty:hidden",
          depth < 2 &&
            "relative pl-6 before:absolute before:bottom-0 before:left-[7.5px] before:top-2.5 before:border-l before:border-border",
          props.class as ClassValue,
        )}
        {...omit(props, "class")}
      />
    </Depth>
  )
}
const Line = createContext<Accessor<StepState>>()
export type TraceLineProps = Span & { state?: StepState }
export function TraceLine(props: TraceLineProps) {
  const state = () => props.state ?? "done"
  return (
    <Line value={state}>
      <span
        data-slot="trace-line"
        data-state={state()}
        class={cn(
          "flex min-w-0 items-center gap-2 text-sm text-muted-foreground tabular-nums data-[state=queued]:text-queued data-[state=waiting]:text-foreground data-[state=failed]:text-failure",
          props.class as ClassValue,
        )}
        {...omit(props, "state", "class")}
      />
    </Line>
  )
}
export function TraceIcon(
  props: Omit<ComponentProps<typeof StateIcon>, "state">,
) {
  const state = useContext(Line)
  return <StateIcon state={state()} data-slot="trace-icon" {...props} />
}
export function TraceTitle(props: Span) {
  const state = useContext(Line)
  return (
    <span
      data-slot="trace-title"
      data-state={state()}
      class={cn(
        "truncate",
        state() === "running" &&
          "motion-safe:animate-shimmer motion-safe:bg-[linear-gradient(90deg,var(--muted-foreground)_35%,var(--foreground)_50%,var(--muted-foreground)_65%)] motion-safe:bg-size-[250%_100%] motion-safe:bg-position-[100%_0] motion-safe:bg-clip-text motion-safe:text-transparent motion-reduce:text-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function TraceDetail(props: Span) {
  return (
    <span
      data-slot="trace-detail"
      class={cn("truncate text-[13px] tabular-nums", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function TraceHeader(props: {
  expandable: boolean
  children: Element
  detail?: Element
}) {
  const ctx = useContext(Item)
  const line = () => (
    <TraceLine state={ctx.state()}>
      <TraceIcon />
      <TraceTitle>{props.children}</TraceTitle>
      <Show when={props.detail}>
        <TraceDetail>{props.detail}</TraceDetail>
      </Show>
    </TraceLine>
  )
  return (
    <Show when={props.expandable} fallback={line()}>
      <TraceTrigger>{line()}</TraceTrigger>
    </Show>
  )
}

const listeners = new Set<(now: number) => void>()
let timer: ReturnType<typeof setInterval> | undefined
export function createNow(active: Accessor<boolean>) {
  const [now, setNow] = createSignal<number>()
  createEffect(createMemo(active), (on) => {
    if (!on) return
    setNow(Date.now())
    listeners.add(setNow)
    timer ??= setInterval(() => {
      const time = Date.now()
      for (const update of listeners) update(time)
    }, 1000)
    return () => {
      listeners.delete(setNow)
      if (!listeners.size) {
        clearInterval(timer)
        timer = undefined
      }
    }
  })
  return now
}
export function createDuration(
  step: Accessor<Pick<Step, "startedAt" | "endedAt" | "state">>,
) {
  const now = createNow(
    () =>
      step().state === "running" &&
      step().startedAt != null &&
      step().endedAt == null,
  )
  return () => {
    const { startedAt, endedAt, state } = step()
    const end = endedAt ?? (state === "running" ? now() : undefined)
    return startedAt != null &&
      end != null &&
      Number.isFinite(end - startedAt) &&
      end >= startedAt
      ? formatDuration(end - startedAt)
      : undefined
  }
}
