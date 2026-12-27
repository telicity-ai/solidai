import type { ComponentProps } from "@solidjs/web"
import type { Step } from "@solidual/core"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { Trace } from "~/registry/agent/trace"
import { cn } from "~/registry/lib/cn"
export type PlanProps = ComponentProps<"div"> & {
  steps: readonly Step[]
  label?: string
}
export function Plan(p: PlanProps) {
  return (
    <div
      data-slot="plan"
      class={cn(
        "grid min-w-0 gap-3 rounded-card bg-card p-4 text-sm text-card-foreground wrap-anywhere shadow-card",
        p.class as ClassValue,
      )}
      {...omit(p, "steps", "label", "class", "children")}
    >
      <div class="flex justify-between gap-2 font-medium">
        {p.label ?? "Plan"}
        <span role="status" class="font-normal text-muted-foreground">
          {p.steps.filter((s) => s.state === "done").length} of {p.steps.length}
        </span>
      </div>
      <Trace steps={p.steps} />
    </div>
  )
}
