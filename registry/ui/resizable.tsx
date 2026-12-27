import * as K from "@kobalte/core/resizable"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export function ResizablePanelGroup(
  props: ComponentProps<typeof K.Root<"div">>,
) {
  return (
    <K.Root
      data-slot="resizable-panel-group"
      class={cn(
        "flex min-h-0 min-w-0 data-[orientation=vertical]:flex-col",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function ResizablePanel(props: ComponentProps<typeof K.Panel<"div">>) {
  return (
    <K.Panel
      data-slot="resizable-panel"
      class={cn(
        "min-h-0 min-w-0 overflow-auto wrap-anywhere",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function ResizableHandle(
  props: ComponentProps<typeof K.Handle<"button">>,
) {
  return (
    <K.Handle
      data-slot="resizable-handle"
      class={cn(
        "relative shrink-0 bg-border data-[orientation=horizontal]:w-px data-[orientation=vertical]:h-px after:absolute after:-inset-2 pointer-coarse:after:-inset-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
