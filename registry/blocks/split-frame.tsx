import type { ComponentProps } from "@solidjs/web"
import { formatCost } from "@solidual/core"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"

export function totalCost(items: readonly { cost?: number }[]) {
  let sum = 0,
    known = 0
  for (const { cost } of items)
    if (cost !== undefined && formatCost(cost) !== undefined) {
      sum += cost
      known++
    }
  if (!known || !Number.isFinite(sum)) return "Cost unknown"
  return known === items.length
    ? formatCost(sum)
    : `${formatCost(sum)} (some costs unknown)`
}
export const panel =
  "min-h-0 min-w-0 overflow-auto p-3 @[561px]:p-4 @[681px]:p-6"
export const heading = "m-0 text-sm font-medium tracking-normal"
export function SplitFrame(p: ComponentProps<"div">) {
  return (
    <div
      class={cn(
        "@container min-w-0 h-full overflow-hidden rounded-card bg-card text-sm text-card-foreground shadow-card wrap-anywhere",
        p.class as ClassValue,
      )}
      {...omit(p, "children", "class")}
    >
      <div class="grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,auto)_minmax(0,auto)] @[861px]:grid-rows-[minmax(0,1fr)] @[861px]:grid-cols-[minmax(0,1fr)_360px]">
        {p.children}
      </div>
    </div>
  )
}
