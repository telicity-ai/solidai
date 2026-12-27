// biome-ignore-all lint/a11y/useSemanticElements: custom focus behavior on ARIA groups and controls
import type { ComponentProps } from "@solidjs/web"
import type { Checkpoint as Point } from "@solidual/core"
import type { ClassValue } from "clsx"
import { Flag } from "lucide"
import { createMemo, createSignal, omit, onCleanup, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"
export type CheckpointProps = ComponentProps<"div"> & {
  checkpoint: Point
  onRestore: (id: string) => void | Promise<void>
}
export function Checkpoint(p: CheckpointProps) {
  const session = createMemo(() => p.checkpoint.id)
  const round = createMemo(() => ({ id: session() }))
  return (
    <div
      data-slot="checkpoint"
      class={cn("grid min-w-0 text-sm wrap-anywhere", p.class as ClassValue)}
      {...omit(p, "checkpoint", "onRestore", "class", "children")}
    >
      <Show when={round()} keyed>
        {(_round) => <Restore {...p} />}
      </Show>
    </div>
  )
}
function Restore(p: CheckpointProps) {
  const [confirm, ask] = createSignal(false),
    [busy, setBusy] = createSignal(false),
    [error, fail] = createSignal(false),
    [done, finish] = createSignal(false)
  let lock = false,
    timer: ReturnType<typeof setTimeout> | undefined,
    trigger!: HTMLButtonElement,
    cancel!: HTMLButtonElement
  onCleanup(() => clearTimeout(timer))
  function toggle(next: boolean) {
    if (lock) return
    ask(next)
    fail(false)
    queueMicrotask(() => (next ? cancel : trigger).focus())
  }
  async function restore() {
    if (lock) return
    lock = true
    setBusy(true)
    fail(false)
    try {
      await p.onRestore(p.checkpoint.id)
      const focused = cancel.parentElement?.contains(document.activeElement)
      finish(true)
      ask(false)
      clearTimeout(timer)
      timer = setTimeout(() => finish(false), 2000)
      if (focused) queueMicrotask(() => trigger.focus())
    } catch {
      fail(true)
    } finally {
      lock = false
      setBusy(false)
    }
  }
  return (
    <div
      role="group"
      data-slot="checkpoint-actions"
      class="grid items-center gap-1"
      ref={(el) => {
        el.addEventListener("keydown", (e) => {
          if (e.key === "Escape" && confirm() && !lock) {
            e.preventDefault()
            e.stopPropagation()
            toggle(false)
          }
        })
      }}
    >
      <div
        class="col-start-1 row-start-1 flex items-center gap-2 [&[inert]]:invisible"
        inert={confirm()}
      >
        <Icon icon={Flag} />
        <span>{p.checkpoint.title}</span>
        <span class="flex-1 border-t border-dashed border-border" />
        <button
          type="button"
          ref={trigger}
          class="rounded-full bg-card px-3 py-1.5 shadow-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          onClick={() => toggle(true)}
        >
          {done() ? "Restored" : "Restore"}
        </button>
        <span role="status" class="sr-only">
          {done() && "Restored"}
        </span>
      </div>
      <div
        class="col-start-1 row-start-1 flex flex-wrap items-center gap-2 [&[inert]]:invisible"
        inert={!confirm()}
      >
        <span class="flex-1 basis-36">Later changes will be removed</span>
        <button
          type="button"
          ref={cancel}
          class="order-last rounded-full px-2 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          aria-disabled={busy() ? "true" : "false"}
          onClick={() => toggle(false)}
        >
          Cancel
        </button>
        <Button
          aria-disabled={busy() ? "true" : "false"}
          onClick={() => {
            if (confirm()) void restore()
          }}
        >
          Confirm
        </Button>
      </div>
      <Show when={error()}>
        <span role="alert" class="text-failure">
          Could not restore. Try again
        </span>
      </Show>
    </div>
  )
}
