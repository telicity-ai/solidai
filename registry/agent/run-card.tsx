import type { ComponentProps } from "@solidjs/web"
import type { Run, StepState } from "@solidual/core"
import type { ClassValue } from "clsx"
import { type Element, omit, Show } from "solid-js"
import { createDuration, TraceIcon, TraceLine } from "~/registry/agent/trace"
import { cn } from "~/registry/lib/cn"

export type RunCardProps = Omit<ComponentProps<"div">, "children"> & {
  run: Run
  actions?: Element
  labels?: Partial<Record<StepState, string>>
}
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})
function cost(value?: number) {
  if (value == null || !Number.isFinite(value) || value < 0) return
  return value > 0 && value < 0.01 ? "<$0.01" : dollars.format(value || 0)
}
export function RunCard(p: RunCardProps) {
  const time = createDuration(() => p.run)
  return (
    <div
      data-slot="run-card"
      data-state={p.run.state}
      class={cn(
        "grid min-w-0 gap-3 rounded-card bg-card p-4 text-sm text-card-foreground tabular-nums wrap-anywhere shadow-card",
        p.class as ClassValue,
      )}
      {...omit(p, "run", "actions", "labels", "class")}
    >
      <div class="flex flex-wrap justify-between gap-2">
        <span class="font-medium">{p.run.title}</span>
        <span data-slot="run-cost" class="text-muted-foreground">
          {cost(p.run.cost)}
        </span>
      </div>
      <TraceLine state={p.run.state}>
        <TraceIcon />
        <span class="min-w-0 flex-1">
          {p.labels?.[p.run.state] ??
            p.run.state[0]?.toUpperCase() + p.run.state.slice(1)}
          {p.run.detail && ` · ${p.run.detail}`}
        </span>
        <span
          data-slot="run-duration"
          class="w-[10ch] shrink-0 text-right text-[13px]"
        >
          {time()}
        </span>
      </TraceLine>
      <Show when={p.actions}>{p.actions}</Show>
    </div>
  )
}
