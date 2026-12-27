import type { ComponentProps } from "@solidjs/web"
import { formatDuration, type Span, type StepState } from "@solidual/core"
import type { ClassValue } from "clsx"
import { createMemo, createSignal, For, omit, onSettled, Show } from "solid-js"
import { StateIcon } from "~/registry/agent/state-icon"
import { cn } from "~/registry/lib/cn"
import { createNow } from "~/registry/lib/now"
import {
  axis,
  barClass,
  barStyle,
  duration,
  durationText,
  interval,
  live,
  pack,
} from "~/registry/lib/timeline"

export interface Lane {
  id: string
  title: string
  spans: Span[]
  level?: number
  state?: StepState
  note?: string
}
export type LanesProps = Omit<ComponentProps<"div">, "children"> & {
  lanes: Lane[]
  now?: number
  labels?: Partial<Record<StepState, string>>
}
const attention = ["waiting", "running", "failed", "queued", "stopped"] as const
export function Lanes(p: LanesProps) {
  const detailed = createMemo(() =>
    p.lanes.some(
      (l) =>
        l.level !== undefined || l.state !== undefined || l.note !== undefined,
    ),
  )
  function agent(l: Lane) {
    return [
      l.title,
      l.level !== undefined ? `Level ${l.level + 1}` : undefined,
      l.state && label(l.state),
      l.note,
    ]
      .filter(Boolean)
      .join(" · ")
  }
  const spans = createMemo(() => p.lanes.flatMap((l) => l.spans))
  const clock = createNow(() => p.now === undefined && spans().some(live))
  const now = () => p.now ?? clock()
  const scale = createMemo(() => axis(spans(), now()))
  const label = (s: StepState) =>
    p.labels?.[s] ?? s[0]?.toUpperCase() + s.slice(1)
  // What needs attention, once each. "Done" only when nothing else is left.
  const summary = (list: readonly Span[]) => {
    const states = new Set(list.map((s) => s.state))
    const shown = attention.filter((s) => states.has(s))
    return (shown.length ? shown : [...states]).map(label).join(" · ")
  }
  const [width, setWidth] = createSignal<number>()
  let ruler!: HTMLDivElement
  onSettled(() => {
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver((entries) =>
      setWidth(entries[0]?.contentRect.width),
    )
    observer.observe(ruler)
    return () => observer.disconnect()
  })
  return (
    <div
      data-slot="lanes"
      class={cn(
        "@container min-w-0 rounded-card bg-card p-4 text-sm text-card-foreground shadow-card",
        p.class as ClassValue,
      )}
      {...omit(p, "lanes", "now", "class", "labels")}
    >
      <div
        aria-hidden="true"
        class={
          detailed()
            ? "grid gap-y-3 gap-x-2 grid-cols-[minmax(0,34%)_minmax(0,1fr)_minmax(0,20%)] @[440px]:grid-cols-[minmax(0,30%)_minmax(0,1fr)_minmax(0,14%)]"
            : "grid gap-y-3 gap-x-3 @min-[300px]:grid-cols-[minmax(0,25%)_1fr]"
        }
      >
        <div
          ref={ruler}
          dir="ltr"
          class={cn(
            "flex flex-wrap justify-between text-xs text-muted-foreground tabular-nums",
            detailed() ? "col-start-2" : "@min-[300px]:col-start-2",
          )}
        >
          <span>0s</span>
          <span>{formatDuration(duration(scale()))}</span>
        </div>
        <For each={p.lanes} keyed={(l) => l.id}>
          {(lane) => {
            const layout = createMemo(() =>
              pack(lane().spans, scale(), now(), width()),
            )
            return (
              <div class="col-span-full grid grid-cols-subgrid items-center gap-y-1">
                <div
                  class="flex min-w-0 items-center gap-1.5 wrap-anywhere"
                  style={{
                    "padding-inline-start": `${Math.max(0, Math.min(2, lane().level ?? 0)) * 10}px`,
                  }}
                >
                  <Show when={lane().state}>
                    {(state) => (
                      <StateIcon state={state()} class="size-3.5 shrink-0" />
                    )}
                  </Show>
                  <div class="min-w-0">
                    {lane().title}
                    <div class="text-xs text-muted-foreground">
                      <Show
                        when={lane().state}
                        fallback={summary(lane().spans)}
                      >
                        {(state) => <span>{label(state())}</span>}
                      </Show>
                    </div>
                  </div>
                </div>
                <div
                  data-slot="lane-track"
                  class="relative"
                  style={{ height: `${layout().rows * 24 - 4}px` }}
                >
                  <For each={layout().bars} keyed={(b) => b.span.id}>
                    {(b) => (
                      <span
                        data-slot="lane-bar"
                        data-state={b().span.state}
                        title={[
                          b().span.title,
                          label(b().span.state),
                          durationText(b().span, now()),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                        class={cn(
                          "absolute h-5 rounded-md",
                          barClass(b().span.state),
                        )}
                        style={{
                          ...barStyle(b().time, scale()),
                          top: `${24 * b().row}px`,
                        }}
                      />
                    )}
                  </For>
                </div>
                <Show when={detailed()}>
                  <span class="text-right text-[13px] tabular-nums wrap-anywhere">
                    {lane().note}
                  </span>
                </Show>
              </div>
            )
          }}
        </For>
      </div>
      <div class="sr-only">
        <table>
          <caption>Timeline · {formatDuration(duration(scale()))}</caption>
          <thead>
            <tr>
              <th>Agent</th>
              <th>Task</th>
              <th>State</th>
              <th>Start</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
            <For each={p.lanes} keyed={(l) => l.id}>
              {(lane) => (
                <>
                  <Show when={!lane().spans.length}>
                    <tr>
                      <th>{agent(lane())}</th>
                      <td colspan="4">No spans</td>
                    </tr>
                  </Show>
                  <For each={lane().spans} keyed={(s) => s.id}>
                    {(s) => {
                      const time = () => interval(s(), now())
                      return (
                        <tr>
                          <th>{agent(lane())}</th>
                          <td>{s().title}</td>
                          <td>{label(s().state)}</td>
                          <td>
                            {formatDuration(
                              duration({
                                start: scale().start,
                                end: time().start,
                              }),
                            )}
                          </td>
                          <td>{durationText(s(), now()) ?? "Unknown"}</td>
                        </tr>
                      )
                    }}
                  </For>
                </>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </div>
  )
}
