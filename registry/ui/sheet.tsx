import * as K from "@kobalte/core/dialog"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export const Sheet = K.Root
export function SheetTrigger(
  props: ComponentProps<typeof K.Trigger<"button">>,
) {
  return (
    <K.Trigger
      data-slot="sheet-trigger"
      data-state={K.useDialogContext().isOpen() ? "open" : "closed"}
      class={cn(
        "inline-flex min-h-8 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-secondary px-[13px] text-sm font-medium wrap-anywhere text-secondary-foreground disabled:opacity-40 pointer-fine:enabled:hover:bg-fill-strong pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function SheetOverlay(props: ComponentProps<typeof K.Overlay<"div">>) {
  return (
    <K.Overlay
      data-slot="sheet-overlay"
      class={cn(
        "fixed inset-0 z-50 bg-black/32 motion-safe:transition-opacity motion-safe:duration-150 motion-safe:starting:opacity-0",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function SheetContent(props: ComponentProps<typeof K.Content<"div">>) {
  return (
    <K.Portal>
      <SheetOverlay />
      <K.Content
        data-slot="sheet-content"
        data-state={K.useDialogContext().isOpen() ? "open" : "closed"}
        class={cn(
          "fixed inset-y-0 right-0 z-50 w-96 max-w-[calc(100vw-1rem)] overflow-auto overscroll-contain bg-card p-5 text-sm wrap-anywhere text-card-foreground shadow-card motion-safe:transition-[translate] motion-safe:duration-250 motion-safe:ease-out-strong motion-safe:starting:translate-x-full",
          props.class as ClassValue,
        )}
        {...omit(props, "class")}
      />
    </K.Portal>
  )
}
export function SheetTitle(props: ComponentProps<typeof K.Title<"h2">>) {
  return (
    <K.Title
      data-slot="sheet-title"
      class={cn("font-semibold", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function SheetDescription(
  props: ComponentProps<typeof K.Description<"p">>,
) {
  return (
    <K.Description
      data-slot="sheet-description"
      class={cn("my-3 text-muted-foreground", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function SheetClose(
  props: ComponentProps<typeof K.CloseButton<"button">>,
) {
  return (
    <K.CloseButton
      data-slot="sheet-close"
      class={cn(
        "inline-flex min-h-8 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-secondary px-[13px] text-sm font-medium wrap-anywhere text-secondary-foreground disabled:opacity-40 pointer-fine:enabled:hover:bg-fill-strong pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
