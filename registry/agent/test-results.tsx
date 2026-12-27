import type { ComponentProps } from "@solidjs/web"
import { formatDuration, type TestCase, type TestReport } from "@solidual/core"
import type { ClassValue } from "clsx"
import { createSignal, For, omit, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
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
        {p.report.cases.length} {p.report.cases.length === 1 ? "test" : "tests"}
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
        <details>
          <summary class="cursor-pointer text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
            {cases("passed").length} passed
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
  const label = () =>
    [
      p.item.suite,
      p.item.title,
      p.item.state,
      p.item.duration === undefined ? null : formatDuration(p.item.duration),
    ]
      .filter(Boolean)
      .join(" · ")
  return (
    <div
      data-slot="test-result"
      data-state={p.item.state}
      class="flex flex-wrap items-start gap-2 py-1 data-[state=failed]:text-failure"
    >
      <div class="min-w-0 flex-1">
        <Show when={p.item.state === "failed"} fallback={label()}>
          <details>
            <summary class="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
              {label()}
            </summary>
            <div class="whitespace-pre-wrap font-mono text-[13px]">
              {p.item.error ?? "No error details"}
            </div>
          </details>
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
