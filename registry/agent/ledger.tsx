import type { ComponentProps } from "@solidjs/web"
import type { LedgerEntry } from "@solidual/core"
import type { ClassValue } from "clsx"
import { Undo2 } from "lucide"
import { createSignal, For, omit, onCleanup, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"

const labels = {
  available: "Undo",
  running: "Undoing…",
  done: "Undone",
  impossible: "Can't be undone",
  error: "Could not undo. Try again.",
  empty: "No changes yet",
}
export type LedgerProps = Omit<ComponentProps<"div">, "children"> & {
  entries: readonly LedgerEntry[]
  onUndo: (id: string) => void | Promise<void>
  labels?: Partial<typeof labels>
}
export function Ledger(p: LedgerProps) {
  return (
    <div
      data-slot="ledger"
      class={cn(
        "grid min-w-0 gap-2 rounded-card bg-card p-4 text-sm text-card-foreground wrap-anywhere shadow-card",
        p.class as ClassValue,
      )}
      {...omit(p, "entries", "onUndo", "labels", "class")}
    >
      <For
        each={p.entries}
        keyed={(e) => e.id}
        fallback={p.labels?.empty ?? labels.empty}
      >
        {(entry) => (
          <LedgerRow entry={entry()} labels={p.labels} onUndo={p.onUndo} />
        )}
      </For>
    </div>
  )
}
export function LedgerRow(
  p: Pick<LedgerProps, "labels" | "onUndo"> & { entry: LedgerEntry },
) {
  let row!: HTMLDivElement
  const label = (key: keyof typeof labels) => p.labels?.[key] ?? labels[key]
  return (
    <div
      data-slot="ledger-row"
      data-state={p.entry.undo}
      ref={row}
      tabindex={-1}
      class="grid grid-cols-[minmax(0,1fr)_min(48%,8rem)] items-center gap-2 rounded-option focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <span>{p.entry.title}</span>
      <Show
        when={p.entry.undo === "available"}
        fallback={
          <span
            role="status"
            class="flex min-h-8 items-center justify-end text-end text-muted-foreground pointer-coarse:min-h-11"
          >
            {label(p.entry.undo)}
          </span>
        }
      >
        {(_available) => {
          // A new availability period gets its own promise and error state.
          const [busy, setBusy] = createSignal(false),
            [error, fail] = createSignal(false)
          let locked = false
          onCleanup(() => {
            if (
              row &&
              row.querySelector("button") === row.ownerDocument.activeElement
            )
              row.focus({ preventScroll: true })
          })
          async function undo(event: MouseEvent) {
            if (
              locked ||
              event.defaultPrevented ||
              p.entry.undo !== "available"
            )
              return
            locked = true
            if (row.contains(document.activeElement))
              row.focus({ preventScroll: true })
            setBusy(true)
            fail(false)
            // After success the owner changes `undo`, which ends this lock.
            // Opening it earlier could undo the same thing twice.
            try {
              await p.onUndo(p.entry.id)
            } catch {
              locked = false
              fail(true)
              setBusy(false)
            }
          }
          return (
            <>
              <Show
                when={!busy()}
                fallback={
                  <span
                    role="status"
                    class="flex min-h-8 items-center justify-end text-muted-foreground pointer-coarse:min-h-11"
                  >
                    {label("running")}
                  </span>
                }
              >
                <Button
                  variant="soft"
                  class="justify-self-end pointer-coarse:h-11"
                  aria-label={`${label("available")}: ${p.entry.title}`}
                  onClick={undo}
                >
                  <Icon icon={Undo2} />
                  {label("available")}
                </Button>
              </Show>
              <Show when={error()}>
                <span role="alert" class="col-span-2 text-failure">
                  {label("error")}
                </span>
              </Show>
            </>
          )
        }}
      </Show>
    </div>
  )
}
