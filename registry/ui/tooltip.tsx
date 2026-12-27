import * as K from "@kobalte/core/tooltip"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export function Tooltip(props: K.TooltipRootProps) {
  return <K.Root {...props} />
}
export function TooltipTrigger(
  props: ComponentProps<typeof K.Trigger<"button">>,
) {
  const ctx = K.useTooltipContext()
  return (
    <K.Trigger
      data-slot="tooltip-trigger"
      data-state={ctx.isOpen() ? "open" : "closed"}
      class={cn(
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground relative after:absolute after:-inset-y-1.5 after:inset-x-0 inline-flex min-h-8 items-center gap-2 text-sm font-medium",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function TooltipContent(props: ComponentProps<typeof K.Content<"div">>) {
  const ctx = K.useTooltipContext()
  return (
    <K.Portal>
      <K.Content
        data-slot="tooltip-content"
        data-state={ctx.isOpen() ? "open" : "closed"}
        class={cn(
          "rounded-[10px] bg-foreground px-2 py-1 text-xs text-background",
          props.class as ClassValue,
        )}
        {...omit(props, "class")}
      />
    </K.Portal>
  )
}
