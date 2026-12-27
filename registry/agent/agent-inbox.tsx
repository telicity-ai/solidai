import type { ComponentProps } from "@solidjs/web"
import { byAttention, needsYou, type Run, type StepState } from "@solidual/core"
import type { ClassValue } from "clsx"
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  omit,
  onSettled,
  Show,
} from "solid-js"
import { StateIcon } from "~/registry/agent/state-icon"
import { cn } from "~/registry/lib/cn"
import { createSelection, type SelectionProps } from "~/registry/lib/tree"

export type AgentInboxProps = Omit<ComponentProps<"div">, "children"> &
  SelectionProps & {
    runs: readonly Run[]
    labels?: Partial<Record<StepState, string>>
    countLabel?: (count: number) => string
  }
export function AgentInbox(p: AgentInboxProps) {
  let list!: HTMLDivElement
  const [hover, setHover] = createSignal(false)
  const [focus, setFocus] = createSignal(false)
  const count = createMemo(() =>
    p.runs.reduce((sum, run) => sum + needsYou(run), 0),
  )
  const rows = createMemo<Run[]>((previous) => {
    const sorted = [...p.runs].sort(byAttention)
    if (!(hover() || focus()) || !previous) return sorted
    const remaining = new Map(sorted.map((run) => [run.id, run]))
    const kept: Run[] = []
    for (const old of previous) {
      const run = remaining.get(old.id)
      if (run) kept.push(run)
      remaining.delete(old.id)
    }
    return kept.concat([...remaining.values()])
  })
  const choices = createMemo(() =>
    rows().map((run) => ({ key: run.id, value: run.id })),
  )
  const selection = createSelection(p, choices)
  const buttons = () => Array.from(list.querySelectorAll("button"))
  let focused: string | undefined
  const [last, setLast] = createSignal<string>()
  // One tab stop: the row in use, else the selected one, else the first.
  const stop = createMemo(() => {
    const has = (id?: string) => rows().some((run) => run.id === id)
    const current = last()
    if (has(current)) return current
    const chosen = selection.selected()?.key
    return has(chosen) ? chosen : rows()[0]?.id
  })
  createEffect(rows, (next, prev) => {
    if (focused === undefined || next.some((r) => r.id === focused)) return
    const i = prev?.findIndex((r) => r.id === focused) ?? 0
    const button = buttons()[Math.min(i, next.length - 1)]
    if (button) button.focus()
    else {
      focused = undefined
      setFocus(false)
      list.focus()
    }
  })
  onSettled(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal, capture: true }
    let point: PointerEvent | undefined
    function enter(e: PointerEvent) {
      point = e
      setHover(true)
    }
    function leave() {
      point = undefined
      setHover(false)
    }
    list.addEventListener("pointerenter", enter, { signal: options.signal })
    list.addEventListener("pointermove", enter, options)
    list.addEventListener("pointerdown", enter, options)
    list.addEventListener("pointerleave", leave, { signal: options.signal })
    window.addEventListener("pointercancel", leave, options)
    window.addEventListener(
      "pointerup",
      (e) => {
        if (e.pointerType === "touch") leave()
      },
      options,
    )
    window.addEventListener(
      "scroll",
      () => {
        if (
          point &&
          !list.contains(
            document.elementFromPoint(point.clientX, point.clientY),
          )
        )
          leave()
      },
      options,
    )
    window.addEventListener(
      "blur",
      () => {
        leave()
        focused = undefined
        setFocus(false)
      },
      { signal: options.signal },
    )
    function track() {
      const button = buttons().find((b) => b === document.activeElement)
      focused = button?.dataset.run
      setLast(focused)
      setFocus(!!button)
    }
    window.addEventListener("focus", track, { signal: options.signal })
    list.addEventListener("focusin", track, options)
    list.addEventListener(
      "focusout",
      (e) => {
        if (list.contains(e.relatedTarget as Node | null)) return
        if (!e.relatedTarget)
          queueMicrotask(() => {
            if (!controller.signal.aborted) track()
          })
        else {
          focused = undefined
          setLast(undefined)
          setFocus(false)
        }
      },
      options,
    )
    return () => controller.abort()
  })
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: delegates events from native buttons
    <div
      data-slot="agent-inbox"
      class={cn(
        "min-w-0 rounded-card bg-card p-4 text-sm text-card-foreground shadow-card",
        p.class as ClassValue,
      )}
      {...omit(
        p,
        "class",
        "runs",
        "labels",
        "countLabel",
        "value",
        "defaultValue",
        "onValueChange",
        "errorLabel",
        "onClick",
        "onKeyDown",
      )}
      onKeyDown={(e) => {
        const handler = p.onKeyDown
        if (typeof handler === "function") handler(e)
        else if (handler) handler[0](handler[1] as never, e)
        if (e.defaultPrevented || e.isComposing) return
        const items = buttons(),
          i = items.indexOf(e.target as HTMLButtonElement)
        if (i < 0) return
        // A narrow parent may lay the rows out sideways.
        const step = getComputedStyle(list).direction === "rtl" ? -1 : 1
        const next = {
          ArrowUp: i - 1,
          ArrowDown: i + 1,
          ArrowLeft: i - step,
          ArrowRight: i + step,
          Home: 0,
          End: items.length - 1,
        }[e.key]
        if (next === undefined) return
        e.preventDefault()
        items[next]?.focus()
      }}
      onClick={(e) => {
        const handler = p.onClick
        if (typeof handler === "function") handler(e)
        else if (handler) handler[0](handler[1] as never, e)
        if (e.defaultPrevented || !(e.target instanceof Element)) return
        const key = e.target.closest("button")?.dataset.run
        if (key !== undefined) void selection.choose({ key, value: key })
      }}
    >
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        class="mb-1 font-medium tabular-nums"
      >
        {p.countLabel?.(count()) ??
          (count() === 1 ? "1 needs you" : `${count()} need you`)}
      </div>
      <div
        ref={list}
        data-slot="inbox-list"
        tabindex="-1"
        class="focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <For each={rows()} keyed={(r) => r.id}>
          {(run) => {
            const state = createMemo<StepState>(() =>
              needsYou(run()) ? "waiting" : run().state,
            )
            return (
              <button
                type="button"
                data-slot="inbox-row"
                data-run={run().id}
                tabindex={stop() === run().id ? 0 : -1}
                data-state={state()}
                aria-current={
                  selection.selected()?.key === run().id ? "true" : undefined
                }
                class="group/row flex min-h-8 w-full pointer-coarse:min-h-11 items-center gap-2 rounded-md px-1 text-left hover:bg-muted aria-current:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
              >
                <StateIcon state={state()} />
                <span
                  class={cn(
                    "min-w-0 flex-1 truncate",
                    state() === "done" &&
                      "text-muted-foreground group-hover/row:text-foreground group-aria-current/row:text-foreground",
                  )}
                  title={run().title}
                >
                  {run().title}
                </span>
                <span
                  class={cn(
                    "max-w-1/2 text-[13px] text-muted-foreground wrap-anywhere",
                    state() === "waiting" && "text-foreground",
                    state() === "failed"
                      ? "text-failure"
                      : "group-hover/row:text-foreground group-aria-current/row:text-foreground",
                  )}
                >
                  {p.labels?.[state()] ??
                    state().charAt(0).toUpperCase() + state().slice(1)}
                </span>
              </button>
            )
          }}
        </For>
      </div>
      <Show when={selection.error() !== undefined}>
        <div role="alert">{p.errorLabel ?? "Could not select. Try again."}</div>
      </Show>
    </div>
  )
}
