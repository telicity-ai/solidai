import type { ComponentProps } from "@solidjs/web"
import { formatDuration, type TestCase, type TestReport } from "@solidual/core"
import type { ClassValue } from "clsx"
import { ChevronRight } from "lucide"
import { createSignal, For, omit, Show } from "solid-js"
import { StateIcon } from "~/registry/agent/state-icon"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"

// Most tests finish within a second, where "0s" says nothing.
const time = (ms: number) =>
  ms < 1000 ? `${Math.round(ms)}ms` : formatDuration(ms)
const icons = {
  failed: "failed",
  running: "running",
  skipped: "stopped",
  passed: "done",
} as const
export type TestResultsProps = ComponentProps<"div"> & {
  report: TestReport
  onOpen?: (id: string) => void | Promise<void>
}
export function TestResults(p: TestResultsProps) {
  const cases = (state: TestCase["state"]) =>
    p.report.cases.filter((c) => c.state === state)
  return (
    <div
      data-slot="test-results"
      class={cn(
        "grid min-w-0 gap-3 rounded-card bg-card p-4 text-sm text-card-foreground wrap-anywhere shadow-card",
        p.class as ClassValue,
      )}
      {...omit(p, "report", "onOpen", "class", "children")}
    >
      <div
        role="status"
        class="flex flex-wrap justify-between gap-1 font-medium"
      >
        <span>
          {p.report.cases.length}{" "}
          {p.report.cases.length === 1 ? "test" : "tests"}
          <Show when={p.report.duration !== undefined}>
            <span class="font-normal text-muted-foreground tabular-nums">
              {" "}
              · {time(p.report.duration ?? 0)}
            </span>
          </Show>
        </span>
        <Show when={cases("failed").length > 0}>
          <span class="rounded-full bg-failure-tint px-2 text-failure">
            {cases("failed").length} failed
          </span>
        </Show>
      </div>
      <For
        each={[...cases("failed"), ...cases("running"), ...cases("skipped")]}
        keyed={(x) => x.id}
      >
        {(item) => <TestResult item={item()} onOpen={p.onOpen} />}
      </For>
      <Show when={cases("passed").length > 0}>
        <details class="group">
          <summary class="flex cursor-pointer list-none items-center gap-2 rounded-sm text-muted-foreground [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
            <StateIcon state="done" />
            {cases("passed").length} passed
            <Icon icon={ChevronRight} class="size-3 group-open:rotate-90" />
          </summary>
          <For each={cases("passed")} keyed={(x) => x.id}>
            {(item) => <TestResult item={item()} onOpen={p.onOpen} />}
          </For>
        </details>
      </Show>
    </div>
  )
}
export function TestResult(p: {
  item: TestCase
  onOpen?: TestResultsProps["onOpen"]
}) {
  const [busy, setBusy] = createSignal(false)
  const [failed, fail] = createSignal(false)
  let lock = false
  async function open() {
    if (lock) return
    lock = true
    setBusy(true)
    fail(false)
    try {
      await p.onOpen?.(p.item.id)
    } catch {
      fail(true)
    } finally {
      lock = false
      setBusy(false)
    }
  }
  const line = () => (
    <>
      <StateIcon class="mt-0.5" state={icons[p.item.state]} />
      <span class="min-w-0 flex-1">
        {p.item.suite && `${p.item.suite} · `}
        {p.item.title}
      </span>
      <span class="shrink-0 text-[13px] text-muted-foreground tabular-nums">
        {p.item.state.charAt(0).toUpperCase() + p.item.state.slice(1)}
        {p.item.duration !== undefined && ` · ${time(p.item.duration)}`}
      </span>
    </>
  )
  return (
    <div
      data-slot="test-result"
      data-state={p.item.state}
      class="flex flex-wrap items-start gap-2 py-1 data-[state=failed]:text-failure"
    >
      <div class="min-w-0 flex-1">
        <Show
          when={p.item.state === "failed" && p.item.error}
          fallback={<div class="flex gap-2">{line()}</div>}
        >
          {(error) => (
            <details class="group">
              <summary class="flex cursor-pointer list-none gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground [&::-webkit-details-marker]:hidden">
                {line()}
                <Icon
                  icon={ChevronRight}
                  class="mt-1 size-3 text-muted-foreground group-open:rotate-90"
                />
              </summary>
              <div class="mt-1 ml-6 whitespace-pre-wrap font-mono text-[13px]">
                {error()}
              </div>
            </details>
          )}
        </Show>
      </div>
      <Show when={p.onOpen}>
        <Button
          variant="ghost"
          aria-disabled={busy() ? "true" : "false"}
          onClick={open}
        >
          Open
        </Button>
      </Show>
      <Show when={failed()}>
        <span role="alert">Could not open. Try again</span>
      </Show>
    </div>
  )
}
