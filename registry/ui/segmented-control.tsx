// biome-ignore-all lint/a11y/useSemanticElements: custom focus behavior on ARIA groups and controls
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { createSignal, For, omit, Show, untrack } from "solid-js"
import { cn } from "~/registry/lib/cn"

export type Segment = { value: string; label: string; disabled?: boolean }
export type SegmentedControlProps = Omit<ComponentProps<"div">, "onChange"> & {
  options: readonly Segment[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void | Promise<void>
  disabled?: boolean
}
export function SegmentedControl(p: SegmentedControlProps) {
  const [local, set] = createSignal(untrack(() => p.defaultValue))
  const [error, fail] = createSignal(false)
  const [busy, pending] = createSignal(false)
  const value = () => p.value ?? local()
  const enabled = () => p.options.filter((o) => !o.disabled)
  const tab = () => enabled().find((o) => o.value === value()) ?? enabled()[0]
  let lock = false
  async function select(option: Segment) {
    if (lock || option.disabled || p.disabled || value() === option.value)
      return
    lock = true
    pending(true)
    fail(false)
    try {
      await p.onValueChange?.(option.value)
      if (p.value === undefined) set(option.value)
    } catch {
      fail(true)
    } finally {
      lock = false
      pending(false)
    }
  }
  function key(e: KeyboardEvent, item: Segment) {
    const list = enabled(),
      i = list.findIndex((o) => o.value === item.value)
    const index = (
      {
        ArrowLeft: i - 1,
        ArrowUp: i - 1,
        ArrowRight: i + 1,
        ArrowDown: i + 1,
        Home: 0,
        End: list.length - 1,
      } as Record<string, number>
    )[e.key]
    if (index === undefined || e.defaultPrevented) return
    e.preventDefault()
    const option = list[(index + list.length) % list.length]
    if (!option) return
    const parent = (e.currentTarget as HTMLElement).parentElement
    parent
      ?.querySelectorAll<HTMLButtonElement>("button")
      [p.options.indexOf(option)]?.focus()
    void select(option)
  }
  return (
    <>
      <div
        role="radiogroup"
        aria-label="Options"
        data-slot="segmented-control"
        class={cn(
          "inline-flex max-w-full min-w-0 items-center overflow-x-auto rounded-full bg-fill-strong p-[3px] text-sm",
          p.class as ClassValue,
        )}
        {...omit(
          p,
          "class",
          "options",
          "value",
          "defaultValue",
          "onValueChange",
          "disabled",
          "children",
        )}
      >
        <For each={p.options} keyed={(o) => o.value}>
          {(o) => (
            <button
              type="button"
              role="radio"
              data-slot="segment"
              class="min-h-[30px] shrink-0 rounded-full px-3 text-foreground outline-foreground focus-visible:outline-2 aria-checked:bg-card aria-checked:text-card-foreground aria-checked:shadow-control disabled:opacity-50"
              aria-checked={value() === o().value ? "true" : "false"}
              disabled={p.disabled || o().disabled}
              aria-disabled={
                busy() || p.disabled || o().disabled ? "true" : "false"
              }
              tabindex={tab()?.value === o().value ? 0 : -1}
              onKeyDown={(e) => key(e, o())}
              onClick={() => select(o())}
            >
              {o().label}
            </button>
          )}
        </For>
      </div>
      <Show when={error()}>
        <span role="alert" class="text-failure">
          Could not change. Try again
        </span>
      </Show>
    </>
  )
}
