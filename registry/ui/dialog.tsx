import * as K from "@kobalte/core/dialog"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export const Dialog = K.Root
export function DialogTrigger(
  props: ComponentProps<typeof K.Trigger<"button">>,
) {
  return (
    <K.Trigger
      data-slot="dialog-trigger"
      data-state={K.useDialogContext().isOpen() ? "open" : "closed"}
      class={cn(
        "inline-flex min-h-8 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-secondary px-[13px] text-sm font-medium wrap-anywhere text-secondary-foreground disabled:opacity-40 pointer-fine:enabled:hover:bg-fill-strong pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function DialogOverlay(props: ComponentProps<typeof K.Overlay<"div">>) {
  return (
    <K.Overlay
      data-slot="dialog-overlay"
      class={cn(
        "fixed inset-0 z-50 bg-foreground/30",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function DialogContent(props: ComponentProps<typeof K.Content<"div">>) {
  return (
    <K.Portal>
      <DialogOverlay />
      <K.Content
        data-slot="dialog-content"
        data-state={K.useDialogContext().isOpen() ? "open" : "closed"}
        class={cn(
          "z-50 max-w-[calc(100vw-1rem)] overflow-auto overscroll-contain bg-card text-sm wrap-anywhere text-card-foreground shadow-card fixed top-1/2 left-1/2 w-[28rem] -translate-x-1/2 -translate-y-1/2 max-h-[90dvh] rounded-[22px] p-5",
          props.class as ClassValue,
        )}
        {...omit(props, "class")}
      />
    </K.Portal>
  )
}
export function DialogTitle(props: ComponentProps<typeof K.Title<"h2">>) {
  return (
    <K.Title
      data-slot="dialog-title"
      class={cn("font-semibold", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function DialogDescription(
  props: ComponentProps<typeof K.Description<"p">>,
) {
  return (
    <K.Description
      data-slot="dialog-description"
      class={cn("my-3 text-muted-foreground", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function DialogClose(
  props: ComponentProps<typeof K.CloseButton<"button">>,
) {
  return (
    <K.CloseButton
      data-slot="dialog-close"
      class={cn(
        "inline-flex min-h-8 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-secondary px-[13px] text-sm font-medium wrap-anywhere text-secondary-foreground disabled:opacity-40 pointer-fine:enabled:hover:bg-fill-strong pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
