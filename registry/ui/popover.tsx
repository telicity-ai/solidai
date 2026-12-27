import * as K from "@kobalte/core/popover"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export const Popover = K.Root
export function PopoverTrigger(
  props: ComponentProps<typeof K.Trigger<"button">>,
) {
  return (
    <K.Trigger
      data-slot="popover-trigger"
      data-state={K.usePopoverContext().isOpen() ? "open" : "closed"}
      class={cn(
        "inline-flex min-h-8 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-secondary px-[13px] text-sm font-medium wrap-anywhere text-secondary-foreground disabled:opacity-40 pointer-fine:enabled:hover:bg-fill-strong pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function PopoverContent(props: ComponentProps<typeof K.Content<"div">>) {
  return (
    <K.Portal>
      <K.Content
        data-slot="popover-content"
        data-state={K.usePopoverContext().isOpen() ? "open" : "closed"}
        class={cn(
          "z-50 max-h-[min(60dvh,24rem)] max-w-[calc(100vw-1rem)] overflow-auto overscroll-contain rounded-card bg-card p-2 text-sm wrap-anywhere text-card-foreground shadow-card w-64 p-4",
          props.class as ClassValue,
        )}
        {...omit(props, "class")}
      />
    </K.Portal>
  )
}
export function PopoverTitle(props: ComponentProps<typeof K.Title<"h2">>) {
  return (
    <K.Title
      data-slot="popover-title"
      class={cn("font-semibold", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function PopoverDescription(
  props: ComponentProps<typeof K.Description<"p">>,
) {
  return (
    <K.Description
      data-slot="popover-description"
      class={cn("my-3 text-muted-foreground", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function PopoverClose(
  props: ComponentProps<typeof K.CloseButton<"button">>,
) {
  return (
    <K.CloseButton
      data-slot="popover-close"
      class={cn(
        "inline-flex min-h-8 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-secondary px-[13px] text-sm font-medium wrap-anywhere text-secondary-foreground disabled:opacity-40 pointer-fine:enabled:hover:bg-fill-strong pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
