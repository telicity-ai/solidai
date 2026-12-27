// biome-ignore-all lint/a11y/useSemanticElements lint/a11y/noNoninteractiveTabindex: custom focus behavior on ARIA groups and controls
import type { ComponentProps } from "@solidjs/web"
import type { DiffHunk, FileChange } from "@solidual/core"
import type { ClassValue } from "clsx"
import { createMemo, createSignal, For, omit, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
export type DiffProps = ComponentProps<"div"> & {
  file: FileChange
  onDecide?: (
    id: string,
    decision: DiffHunk["decision"],
  ) => void | Promise<void>
}
export function Diff(p: DiffProps) {
  const large = createMemo(
    () => (p.file.hunks ?? []).reduce((n, h) => n + h.lines.length, 0) > 500,
  )
  const path = createMemo(() => p.file.path)
  const round = createMemo(() => ({ path: path(), large: large() }))
  const [visible, set] = createSignal<ReturnType<typeof round>>()
  const open = () => !large() || visible() === round()
  return (
    <div
      data-slot="diff"
      data-state={p.file.status}
      class={cn(
        "grid min-w-0 gap-3 rounded-card bg-card text-sm text-card-foreground wrap-anywhere shadow-card p-0 pb-3",
        p.class as ClassValue,
      )}
      {...omit(p, "class", "file", "onDecide", "children")}
    >
      <div class="flex flex-wrap items-center gap-2 px-4 pt-3">
        <span class="min-w-0 flex-1 font-medium">
          {p.file.from && `${p.file.from} → `}
          {p.file.path}
        </span>
        <span class="text-muted-foreground">
          {p.file.status.charAt(0).toUpperCase() + p.file.status.slice(1)} · +
          {p.file.added} −{p.file.removed}
        </span>
        <Show when={large()}>
          <Button
            variant="soft"
            aria-expanded={open() ? "true" : "false"}
            onClick={() => set(open() ? undefined : round())}
          >
            {open() ? "Collapse" : "Show changes"}
          </Button>
        </Show>
      </div>
      <Show when={open()}>
        <For
          each={p.file.hunks}
          keyed={(h) => JSON.stringify([p.file.path, h.id])}
        >
          {(h) => <DiffSection hunk={h()} onDecide={p.onDecide} />}
        </For>
      </Show>
    </div>
  )
}
export function DiffSection(p: {
  hunk: DiffHunk
  onDecide?: DiffProps["onDecide"]
}) {
  const [busy, pending] = createSignal(false),
    [error, fail] = createSignal(false)
  let lock = false
  async function decide(decision: DiffHunk["decision"], button: HTMLElement) {
    if (lock) return
    lock = true
    pending(true)
    fail(false)
    if (button.matches(":focus")) button.parentElement?.focus()
    try {
      await p.onDecide?.(p.hunk.id, decision)
    } catch {
      fail(true)
    } finally {
      lock = false
      pending(false)
    }
  }
  const rows = createMemo(() => {
    const range = p.hunk.header?.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)/)
    let before = Number(range?.[1]),
      after = Number(range?.[2])
    return p.hunk.lines.map((line) => {
      const old = line.type === "added" ? undefined : before++
      const next = line.type === "removed" ? undefined : after++
      return { ...line, old: line.oldLine ?? old, next: line.newLine ?? next }
    })
  })
  // Without a header or line numbers the position is unknown, so show none.
  const width = createMemo(
    () =>
      rows()
        .reduce((max, r) => Math.max(max, r.old || 0, r.next || 0), 0)
        .toString().length,
  )
  const numbered = createMemo(() => rows().some((r) => r.old || r.next))
  const gutter = (n?: number) => String(n || "").padStart(width())
  return (
    <div data-slot="diff-section" class="grid min-w-0 gap-2">
      <Show when={p.hunk.header}>
        <div class="px-4 font-mono text-xs text-muted-foreground">
          {p.hunk.header}
        </div>
      </Show>
      <div
        role="region"
        aria-label="Changed lines"
        tabindex={0}
        class="min-w-0 overflow-x-auto font-mono text-[13px] leading-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
      >
        <div class="w-max min-w-full">
          <For each={rows()} keyed={false}>
            {(row) => (
              <div
                data-slot="diff-line"
                data-state={row().type}
                class="whitespace-pre px-4 data-[state=added]:bg-added-tint data-[state=added]:text-added data-[state=removed]:bg-failure-tint data-[state=removed]:text-failure"
              >
                <Show when={numbered()}>
                  <span
                    aria-hidden="true"
                    class="inline-block select-none pr-3 text-muted-foreground before:content-[attr(data-gutter)]"
                    data-gutter={`${gutter(row().old)} ${gutter(row().next)}`}
                  />
                </Show>
                <span
                  role="img"
                  aria-label={row().type}
                  aria-hidden={row().type === "context" ? "true" : undefined}
                  class="inline-block w-[2ch] select-none before:content-[attr(data-sign)]"
                  data-sign={
                    row().type === "added"
                      ? "+"
                      : row().type === "removed"
                        ? "−"
                        : " "
                  }
                />
                {row().text}
              </div>
            )}
          </For>
        </div>
      </div>
      <Show when={p.onDecide}>
        <div
          role="group"
          tabindex={-1}
          class="flex flex-wrap items-center justify-end gap-2 px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        >
          <Show
            when={p.hunk.decision}
            fallback={
              <>
                <Button
                  variant="outline"
                  aria-disabled={busy() ? "true" : "false"}
                  onClick={(e) => decide("rejected", e.currentTarget)}
                >
                  Reject
                </Button>
                <Button
                  aria-disabled={busy() ? "true" : "false"}
                  onClick={(e) => decide("accepted", e.currentTarget)}
                >
                  Accept
                </Button>
              </>
            }
          >
            <span role="status">
              {p.hunk.decision === "accepted" ? "Accepted" : "Rejected"}
            </span>
            <Button
              variant="soft"
              aria-disabled={busy() ? "true" : "false"}
              onClick={(e) => decide(undefined, e.currentTarget)}
            >
              Undo
            </Button>
          </Show>
        </div>
      </Show>
      <Show when={error()}>
        <span role="alert" class="px-4 text-failure">
          Could not save. Try again
        </span>
      </Show>
    </div>
  )
}
