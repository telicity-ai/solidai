import type { ComponentProps } from "@solidjs/web"
import { formatDuration, type Span, type StepState } from "@solidual/core"
import type { ClassValue } from "clsx"
import { createMemo, createSignal, For, omit, onSettled, Show } from "solid-js"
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

export type LanesProps = Omit<ComponentProps<"div">, "children"> & {
  lanes: { id: string; title: string; spans: Span[] }[]
  now?: number
  labels?: Partial<Record<StepState, string>>
}
const attention = ["waiting", "running", "failed", "queued", "stopped"] as const
export function Lanes(p: LanesProps) {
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
        class="grid gap-y-3 gap-x-3 @min-[300px]:grid-cols-[minmax(0,25%)_1fr]"
      >
        <div
          ref={ruler}
          dir="ltr"
          class="flex justify-between text-xs text-muted-foreground tabular-nums @min-[300px]:col-start-2"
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
                <div class="min-w-0 wrap-anywhere">
                  {lane().title}
                  <div class="text-xs text-muted-foreground">
                    {summary(lane().spans)}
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
                      <th>{lane().title}</th>
                      <td colspan="4">No spans</td>
                    </tr>
                  </Show>
                  <For each={lane().spans} keyed={(s) => s.id}>
                    {(s) => {
                      const time = () => interval(s(), now())
                      return (
                        <tr>
                          <th>{lane().title}</th>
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
