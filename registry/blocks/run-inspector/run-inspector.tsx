// biome-ignore-all lint/a11y/noNoninteractiveTabindex: Both regions scroll independently.
import type { ComponentProps } from "@solidjs/web"
import { formatDuration } from "@solidual/core"
import { createMemo, createSignal, For, omit, Show } from "solid-js"
import { ContextMeter } from "~/registry/agent/context-meter"
import { Usage } from "~/registry/agent/usage"
import { Waterfall } from "~/registry/agent/waterfall"
import {
  heading,
  panel,
  SplitFrame,
  totalCost,
} from "~/registry/blocks/split-frame"
import { createNow } from "~/registry/lib/now"
import {
  axis,
  duration,
  durationText,
  live,
  slowest,
} from "~/registry/lib/timeline"
import { Button } from "~/registry/ui/button"
import { exampleSpans, type InspectorSpan } from "./data"

export type InspectorAction = { type: "select" | "rerun"; spanId: string }
export type RunInspectorProps = Omit<ComponentProps<"div">, "children"> & {
  spans?: InspectorSpan[]
  value?: string
  now?: number
  example?: boolean
  onAction: (action: InspectorAction) => void | Promise<void>
}
function flatten(s: InspectorSpan): InspectorSpan[] {
  return [s, ...(s.spans?.flatMap(flatten) ?? [])]
}
export function RunInspector(p: RunInspectorProps) {
  const spans = () => p.spans ?? exampleSpans
  const all = createMemo(() => spans().flatMap(flatten))
  const clock = createNow(() => p.now === undefined && all().some(live))
  const now = () => p.now ?? clock()
  const longest = createMemo(() => slowest(all(), now())?.id)
  const selected = createMemo((previous?: InspectorSpan) => {
    const rows = all()
    return (
      rows.find((s) => s.id === p.value) ??
      rows.find((s) => s.id === previous?.id) ??
      rows.find((s) => s.id === longest()) ??
      rows[0]
    )
  })
  const stats = createMemo(() => [
    [
      "Time",
      all().every((s) => durationText(s, now()) !== undefined)
        ? formatDuration(duration(axis(all(), now())))
        : "Unknown",
    ],
    ["Cost", totalCost(all())],
    ["Errors", String(all().filter((s) => s.state === "failed").length)],
  ])
  return (
    <SplitFrame
      data-slot="run-inspector"
      {...omit(p, "spans", "value", "now", "example", "onAction")}
    >
      <Show when={all().length} fallback={<p class={panel}>No steps yet.</p>}>
        <section aria-label="Run overview" tabindex="0" class={panel}>
          <div class="mb-4 flex flex-wrap justify-between gap-2">
            <dl class="flex flex-wrap gap-x-5 gap-y-2 @[561px]:gap-x-8">
              <For each={stats()} keyed={false}>
                {(stat) => (
                  <div>
                    <dt class="text-muted-foreground">{stat()[0]}</dt>
                    <dd class="m-0 text-xl font-medium tabular-nums @[561px]:text-2xl">
                      {stat()[1]}
                    </dd>
                  </div>
                )}
              </For>
            </dl>
            <Show when={p.example || !p.spans}>
              <span class="text-muted-foreground">Example</span>
            </Show>
          </div>
          <Waterfall
            class="p-0 shadow-none"
            spans={spans()}
            now={now()}
            value={selected()?.id}
            onValueChange={(spanId) => p.onAction({ type: "select", spanId })}
          />
        </section>
        <section
          aria-label="Step details"
          tabindex="0"
          class={`${panel} border-t border-border @[861px]:border-t-0 @[861px]:border-l`}
        >
          <For
            each={[selected()].filter((s) => s !== undefined)}
            keyed={(s) => s.id}
          >
            {(s) => (
              <div class="grid grid-cols-[minmax(0,1fr)] gap-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h2 class={heading}>{s().title}</h2>
                  <Show when={s().id === longest()}>
                    <span class="rounded-full bg-muted px-2 py-0.5 text-xs">
                      Slowest step
                    </span>
                  </Show>
                </div>
                <Show when={s().detail}>
                  <p>{s().detail}</p>
                </Show>
                <dl class="grid gap-2">
                  <div class="flex justify-between gap-2 border-b border-border pb-2">
                    <dt class="text-muted-foreground">State</dt>
                    <dd class="m-0 capitalize">{s().state}</dd>
                  </div>
                  <Show when={durationText(s(), now())}>
                    {(time) => (
                      <div class="flex justify-between gap-2 border-b border-border pb-2">
                        <dt class="text-muted-foreground">Time</dt>
                        <dd class="m-0 tabular-nums">{time()}</dd>
                      </div>
                    )}
                  </Show>
                </dl>
                <Usage
                  cost={s().cost}
                  usage={s().usage}
                  class="p-0 shadow-none"
                />
                <Show when={s().context}>
                  {(context) => <ContextMeter usage={context()} />}
                </Show>
                <Show when={s().error}>
                  <p class="whitespace-pre-wrap text-failure">{s().error}</p>
                </Show>
                <Rerun
                  run={() => p.onAction({ type: "rerun", spanId: s().id })}
                />
              </div>
            )}
          </For>
        </section>
      </Show>
    </SplitFrame>
  )
}
function Rerun(p: { run: () => void | Promise<void> }) {
  const [busy, setBusy] = createSignal(false),
    [error, fail] = createSignal(false)
  let lock = false
  async function rerun() {
    if (lock) return
    lock = true
    setBusy(true)
    fail(false)
    try {
      await p.run()
    } catch {
      fail(true)
    } finally {
      lock = false
      setBusy(false)
    }
  }
  return (
    <>
      <Button
        type="button"
        aria-disabled={busy() ? "true" : "false"}
        onClick={() => void rerun()}
        variant="outline"
      >
        {busy() ? "Rerunning…" : "Rerun from here"}
      </Button>
      <Show when={error()}>
        <p role="alert" class="text-failure">
          Could not rerun. Try again.
        </p>
      </Show>
    </>
  )
}
