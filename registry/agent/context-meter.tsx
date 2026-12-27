import type { ComponentProps } from "@solidjs/web"
import type { ContextUsage } from "@solidual/core"
import type { ClassValue } from "clsx"
import { createMemo, For, omit, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"

export type ContextMeterProps = Omit<ComponentProps<"div">, "children"> & {
  usage: ContextUsage & { used?: number }
  compact?: boolean
  label?: string
  almostFullLabel?: string
}
const count = (n: number) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0)
// Round down, so a nearly full window never reads as full.
const short = (n: number, unit: number) =>
  Math.floor((n / unit) * (n < unit * 10 ? 10 : 1)) / (n < unit * 10 ? 10 : 1)
const format = (n: number) =>
  n >= 1e6 ? `${short(n, 1e6)}M` : n >= 1e3 ? `${short(n, 1e3)}k` : String(n)
export function ContextMeter(p: ContextMeterProps) {
  const total = createMemo(() =>
    p.usage.segments.reduce((sum, s) => sum + count(s.tokens), 0),
  )
  const limit = () => count(p.usage.limit)
  const used = () => count(p.usage.used ?? total())
  const fraction = () => (limit() ? Math.min(1, used() / limit()) : 0)
  const text = () => `${format(used())} of ${format(limit())}`
  const warning = () =>
    fraction() > 0.9 ? (p.almostFullLabel ?? "Almost full") : ""
  const label = () => p.label ?? "Context"
  const description = () =>
    [
      `${text()} tokens used`,
      warning(),
      ...p.usage.segments.map((s) => `${s.label} ${format(count(s.tokens))}`),
    ]
      .filter(Boolean)
      .join(". ")
  return (
    // biome-ignore lint/a11y/useSemanticElements: native meters cannot render segments
    <div
      data-slot="context-meter"
      role="meter"
      aria-label={label()}
      aria-valuemin={0}
      aria-valuemax={limit() || 1}
      aria-valuenow={Math.min(used(), limit())}
      aria-valuetext={description()}
      class={cn(
        "min-w-0 text-sm tabular-nums wrap-anywhere",
        p.compact ? "inline-grid size-4" : "grid gap-2.5",
        p.class as ClassValue,
      )}
      {...omit(p, "usage", "compact", "class", "label", "almostFullLabel")}
    >
      <Show
        when={!p.compact}
        fallback={
          <span
            class="grid place-items-center rounded-full before:size-3 before:rounded-full before:bg-card"
            title={description()}
            style={{
              background: `conic-gradient(var(--foreground) ${fraction() * 100}%, var(--fill-strong) 0)`,
            }}
          />
        }
      >
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-medium">{label()}</span>
          <span class="ml-auto text-muted-foreground">
            {text()} {warning()}
          </span>
        </div>
        <div class="h-2 overflow-hidden rounded-full bg-fill-strong">
          <div
            class="flex h-full overflow-hidden bg-foreground"
            style={{ width: `${fraction() * 100}%` }}
          >
            <For each={p.usage.segments} keyed={(s) => s.id}>
              {(s, i) => (
                <span
                  title={s().label}
                  class="[&+span]:shadow-[inset_2px_0_var(--card)]"
                  style={{
                    width: `${total() ? (count(s().tokens) / total()) * 100 : 0}%`,
                    background: [
                      "var(--foreground)",
                      "var(--muted-foreground)",
                      "color-mix(in srgb,var(--foreground) 34%,var(--card))",
                    ][i() % 3],
                  }}
                />
              )}
            </For>
          </div>
        </div>
      </Show>
    </div>
  )
}
