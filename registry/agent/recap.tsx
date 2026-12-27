import type { ComponentProps } from "@solidjs/web"
import { needsYou, type Run } from "@solidual/core"
import type { ClassValue } from "clsx"
import { createMemo, For, omit, Show } from "solid-js"
import { StateIcon } from "~/registry/agent/state-icon"
import { cn } from "~/registry/lib/cn"

const states = ["waiting", "failed", "done", "stopped"] as const
type State = (typeof states)[number]
export type RecapProps = Omit<ComponentProps<"div">, "children"> & {
  runs: readonly Run[]
  since: number
  onOpen?: (state: State) => void
  label?: (state: State, count: number) => string
}
function summary(state: State, count: number) {
  if (state === "waiting")
    return count === 1 ? "1 thing needs you" : `${count} things need you`
  return (
    count +
    (count === 1 ? " run " : " runs ") +
    (state === "done" ? "finished" : state)
  )
}
export function Recap(p: RecapProps) {
  const totals = createMemo(() => {
    const counts = { waiting: 0, failed: 0, done: 0, stopped: 0 }
    for (const run of p.runs) {
      counts.waiting += needsYou(run)
      if (run.endedAt !== undefined && run.endedAt <= p.since) continue
      if (
        run.state === "failed" ||
        run.state === "done" ||
        run.state === "stopped"
      )
        counts[run.state]++
    }
    return counts
  })
  return (
    <div
      data-slot="recap"
      class={cn(
        "grid min-w-0 gap-1 rounded-card bg-card p-4 text-sm text-card-foreground wrap-anywhere shadow-card",
        p.class as ClassValue,
      )}
      {...omit(p, "runs", "since", "onOpen", "label", "class")}
    >
      <For
        each={states.filter((state) => totals()[state])}
        fallback="Nothing new"
      >
        {(state) => {
          const content = () => (
            <>
              <StateIcon state={state} />
              {(p.label ?? summary)(state, totals()[state])}
            </>
          )
          const style =
            "flex items-center gap-2 py-1 text-start data-[state=done]:text-muted-foreground data-[state=stopped]:text-muted-foreground data-[state=failed]:text-failure"
          return (
            <Show
              when={p.onOpen}
              fallback={
                <div data-slot="recap-row" data-state={state} class={style}>
                  {content()}
                </div>
              }
            >
              <button
                type="button"
                data-slot="recap-row"
                data-state={state}
                class={cn(
                  style,
                  "min-h-8 cursor-pointer rounded-option focus-visible:outline-2 pointer-coarse:min-h-11 pointer-fine:hover:bg-muted pointer-fine:hover:not-data-[state=failed]:text-foreground",
                )}
                onClick={(e) => {
                  if (!e.defaultPrevented) p.onOpen?.(state)
                }}
              >
                {content()}
              </button>
            </Show>
          )
        }}
      </For>
    </div>
  )
}
