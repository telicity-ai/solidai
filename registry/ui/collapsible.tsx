import * as K from "@kobalte/core/collapsible"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { createSignal, omit, untrack } from "solid-js"
import { cn } from "~/registry/lib/cn"
export function Collapsible(props: ComponentProps<typeof K.Root<"div">>) {
  const [open, setOpen] = createSignal(
    untrack(() => props.defaultOpen ?? false),
  )
  const current = () => props.open ?? open()
  return (
    <K.Root
      data-slot="collapsible"
      data-state={current() ? "open" : "closed"}
      open={current()}
      onOpenChange={(value) => {
        setOpen(value)
        props.onOpenChange?.(value)
      }}
      class={cn("text-sm", props.class as ClassValue)}
      {...omit(props, "class", "open", "defaultOpen", "onOpenChange")}
    />
  )
}
export function CollapsibleTrigger(
  props: ComponentProps<typeof K.Trigger<"button">>,
) {
  const ctx = K.useCollapsibleContext()
  return (
    <K.Trigger
      data-slot="collapsible-trigger"
      data-state={ctx.isOpen() ? "open" : "closed"}
      class={cn(
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground relative after:absolute after:-inset-y-1.5 after:inset-x-0 inline-flex min-h-8 items-center gap-2 text-sm font-medium",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function CollapsibleContent(
  props: ComponentProps<typeof K.Content<"div">>,
) {
  const ctx = K.useCollapsibleContext()
  return (
    <K.Content
      data-slot="collapsible-content"
      data-state={ctx.isOpen() ? "open" : "closed"}
      class={cn(
        "wrap-anywhere text-muted-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
