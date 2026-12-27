import type { ComponentProps } from "@solidjs/web"
import { formatCost, formatTokens, type TokenUsage } from "@solidual/core"
import type { ClassValue } from "clsx"
import { createMemo, omit, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"

export type UsageProps = Omit<ComponentProps<"div">, "children"> & {
  cost?: number
  budget?: number
  usage?: TokenUsage
  format?: (cost: number) => string
}
const valid = (n?: number) =>
  n !== undefined && Number.isFinite(n) && n >= 0 ? n : undefined
export function Usage(p: UsageProps) {
  const format = (n: number) => p.format?.(n) ?? formatCost(n) ?? ""
  const budget = () => valid(p.budget)
  const summary = createMemo(() => {
    const cost = valid(p.cost),
      limit = budget()
    if (cost === undefined) return
    const price = format(cost)
    if (limit === undefined) return { price }
    const cap = format(limit)
    const over = cost > limit ? `Over budget by ${format(cost - limit)}` : ""
    // A formatter may hide the difference even for currencies without cents.
    const text =
      cost < limit && price === cap
        ? `Less than ${cap.replace(/^</, "")}`
        : price
    const fraction = limit === 0 ? (cost ? 1 : 0) : Math.min(1, cost / limit)
    return {
      price: text,
      meter: {
        fraction,
        over,
        cap,
        description: [`${text} of ${cap}`, over].filter(Boolean).join(". "),
      },
    }
  })
  return (
    <div
      data-slot="usage"
      class={cn(
        "grid min-w-0 gap-2.5 rounded-card bg-card p-4 text-sm text-card-foreground tabular-nums shadow-card wrap-anywhere",
        p.class as ClassValue,
      )}
      {...omit(p, "class", "cost", "budget", "usage", "format")}
    >
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <span class="font-medium">{summary()?.price ?? "Cost unknown"}</span>
        <Show when={budget() !== undefined}>
          <span class="text-muted-foreground">
            {summary() ? "of" : "Budget"} {format(budget() ?? 0)}
          </span>
        </Show>
      </div>
      <Show when={summary()?.meter}>
        {(m) => (
          <>
            {/* biome-ignore lint/a11y/useSemanticElements: use the same track in every browser */}
            <div
              role="meter"
              aria-label="Budget used"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.floor(m().fraction * 100)}
              aria-valuetext={m().description}
              class="h-2 overflow-hidden rounded-full bg-fill-strong"
            >
              <div
                class="h-full rounded-full bg-foreground"
                style={{
                  width:
                    m().fraction < 1
                      ? `min(${m().fraction * 100}%,calc(100% - 1px))`
                      : "100%",
                }}
              />
            </div>
            <Show when={m().over}>
              <span class="font-medium">{m().over}</span>
            </Show>
          </>
        )}
      </Show>
      <Show when={p.usage}>
        {(u) => (
          <div class="flex flex-wrap justify-between gap-2">
            <div>
              {formatTokens(u().input)} in
              <Show when={u().cached !== undefined}>
                <div class="text-xs text-muted-foreground">
                  {formatTokens(u().cached ?? 0)} cached
                </div>
              </Show>
            </div>
            <div>
              {formatTokens(u().output)} out
              <Show when={u().reasoning !== undefined}>
                <div class="text-xs text-muted-foreground">
                  {formatTokens(u().reasoning ?? 0)} reasoning
                </div>
              </Show>
            </div>
          </div>
        )}
      </Show>
    </div>
  )
}
