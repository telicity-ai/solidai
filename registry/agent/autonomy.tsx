// biome-ignore-all lint/a11y/useSemanticElements: custom focus behavior on ARIA groups and controls
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { createMemo, createSignal, omit, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"

import { type Segment, SegmentedControl } from "~/registry/ui/segmented-control"
export type AutonomyProps = ComponentProps<"div"> & {
  value: string
  levels: readonly (Segment & { description: string; confirm?: boolean })[]
  onValueChange: (value: string) => void | Promise<void>
}
export function Autonomy(p: AutonomyProps) {
  const current = createMemo(() => p.value)
  const round = createMemo(() => ({ value: current() }))
  const [request, ask] = createSignal<{
    round: ReturnType<typeof round>
    value: string
  }>()
  const target = () =>
    request()?.round === round()
      ? p.levels.find(
          (l) => l.value === request()?.value && !l.disabled && l.confirm,
        )
      : undefined
  const [busy, pending] = createSignal(false),
    [error, fail] = createSignal(false)
  let lock = false
  function cancel(root: HTMLElement) {
    if (lock) return
    ask(undefined)
    fail(false)
    root
      .closest("[data-slot=autonomy]")
      ?.querySelector<HTMLElement>("[role=radio][aria-checked=true]")
      ?.focus()
  }
  async function confirm(root: HTMLElement) {
    const choice = target()
    if (!choice || lock) return
    lock = true
    pending(true)
    fail(false)
    const active = request()
    try {
      await p.onValueChange(choice.value)
      if (active === request()) {
        ask(undefined)
        if (root.contains(document.activeElement))
          root
            .closest("[data-slot=autonomy]")
            ?.querySelector<HTMLElement>("[role=radio][aria-checked=true]")
            ?.focus()
      }
    } catch {
      if (active === request()) fail(true)
    } finally {
      lock = false
      pending(false)
    }
  }
  return (
    <div
      data-slot="autonomy"
      class={cn(
        "grid min-w-0 justify-items-center gap-2 text-center text-sm wrap-anywhere",
        p.class as ClassValue,
      )}
      {...omit(p, "class", "value", "levels", "onValueChange", "children")}
    >
      <SegmentedControl
        aria-label="Autonomy"
        options={p.levels}
        value={p.value}
        onValueChange={(value) => {
          if (lock) return
          fail(false)
          if (p.levels.find((l) => l.value === value)?.confirm)
            ask({ value, round: round() })
          else {
            ask(undefined)
            return p.onValueChange(value)
          }
        }}
      />
      <span role="status" class="text-muted-foreground">
        {p.levels.find((l) => l.value === p.value)?.description}
      </span>
      <Show when={target()}>
        {(level) => (
          <div
            role="group"
            class="grid gap-3"
            ref={(el) => {
              el.addEventListener("keydown", (e) => {
                if (e.key === "Escape") {
                  e.stopPropagation()
                  e.preventDefault()
                  cancel(el)
                }
              })
            }}
          >
            <span role="status">
              Switch to {level().label}? {level().description}
            </span>
            <div class="flex justify-center gap-2">
              <Button
                variant="ghost"
                aria-disabled={busy() ? "true" : "false"}
                onClick={(e) => cancel(e.currentTarget)}
              >
                Cancel
              </Button>
              <Button
                aria-disabled={busy() ? "true" : "false"}
                onClick={(e) =>
                  confirm(e.currentTarget.parentElement as HTMLElement)
                }
              >
                Confirm
              </Button>
            </div>
            <Show when={error()}>
              <span role="alert" class="text-failure">
                Could not change. Try again
              </span>
            </Show>
          </div>
        )}
      </Show>
    </div>
  )
}
