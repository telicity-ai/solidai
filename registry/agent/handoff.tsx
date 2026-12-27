import type { ComponentProps } from "@solidjs/web"
import type { Handoff as Transfer } from "@solidual/core"
import type { ClassValue } from "clsx"
import { ArrowRight } from "lucide"
import { For, omit, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Icon } from "~/registry/ui/icon"

export type HandoffProps = Omit<ComponentProps<"div">, "children"> & {
  handoff: Transfer
}
export function Handoff(p: HandoffProps) {
  return (
    <div
      data-slot="handoff"
      class={cn(
        "grid min-w-0 gap-3 rounded-card bg-card p-4 text-sm text-card-foreground wrap-anywhere shadow-card",
        p.class as ClassValue,
      )}
      {...omit(p, "handoff", "class")}
    >
      <div class="flex items-center gap-2 font-medium">
        <bdi>{p.handoff.from}</bdi>
        <Icon icon={ArrowRight} class="shrink-0 rtl:rotate-180" />
        <span class="sr-only"> handed off to </span>
        <bdi>{p.handoff.to}</bdi>
      </div>
      <HandoffList label="Passed on" items={p.handoff.passed} />
      <HandoffList label="Left out" items={p.handoff.omitted} />
    </div>
  )
}
export function HandoffList(p: { label: string; items: Transfer["omitted"] }) {
  return (
    <div data-slot="handoff-list">
      <div class="font-medium">{p.label}</div>
      <ul aria-label={p.label} class="grid gap-1">
        <For
          each={p.items}
          keyed={(item) => item.id}
          fallback={<li>Nothing</li>}
        >
          {(item) => (
            <li>
              {item().title}
              <Show when={item().reason}>
                <div class="text-muted-foreground">{item().reason}</div>
              </Show>
            </li>
          )}
        </For>
      </ul>
    </div>
  )
}
