import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { createEffect, createMemo, createSignal, For, omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
export type SuggestionProps = Omit<
  ComponentProps<"div">,
  "children" | "onSelect"
> & {
  suggestions: string[]
  onSelect: (text: string) => void | Promise<void>
  scroll?: boolean
  errorLabel?: string
}
export function Suggestion(p: SuggestionProps) {
  const [busy, setBusy] = createSignal(false)
  const [failed, setFailed] = createSignal(false)
  const key = createMemo(() => JSON.stringify([p.id, p.suggestions]))
  let active: object | undefined
  createEffect(
    key,
    () => {
      active = undefined
      setBusy(false)
      setFailed(false)
    },
    { defer: true },
  )
  async function select(text: string) {
    if (active) return
    const request = {}
    active = request
    setBusy(true)
    setFailed(false)
    try {
      await p.onSelect(text)
    } catch {
      if (request === active) setFailed(true)
    } finally {
      if (request === active) {
        active = undefined
        setBusy(false)
      }
    }
  }
  return (
    <div
      data-slot="suggestion"
      class={cn("min-w-0", p.class as ClassValue)}
      {...omit(p, "suggestions", "onSelect", "class", "scroll", "errorLabel")}
    >
      <fieldset
        aria-label={p["aria-label"] ?? "Suggestions"}
        aria-busy={busy() ? "true" : "false"}
        tabindex={p.scroll ? 0 : undefined}
        class={cn(
          "flex min-w-0 gap-2 focus-visible:outline-2 focus-visible:outline-offset-2",
          p.scroll ? "overflow-x-auto p-1.5" : "flex-wrap",
        )}
      >
        <For each={p.suggestions}>
          {(text) => (
            <Button
              type="button"
              variant="outline"
              aria-disabled={busy() ? "true" : "false"}
              class={cn(
                "pointer-coarse:min-h-11 after:inset-0",
                p.scroll
                  ? "shrink-0 whitespace-nowrap"
                  : "h-auto min-h-8 max-w-full py-1 wrap-anywhere",
              )}
              onClick={(e) => {
                if (!e.defaultPrevented) void select(text)
              }}
            >
              {text}
            </Button>
          )}
        </For>
      </fieldset>
      <div role="status" class="text-sm wrap-anywhere text-failure">
        {failed() && (p.errorLabel ?? "Could not apply. Try again.")}
      </div>
    </div>
  )
}
