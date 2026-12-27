import * as K from "@kobalte/core/toast"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export const toast = K.toaster
export function ToastProvider(props: ComponentProps<typeof K.Region<"div">>) {
  return (
    <K.Region
      data-slot="toast-provider"
      class={cn(
        "fixed right-4 bottom-4 z-[60] w-80 max-w-[calc(100vw-2rem)]",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function ToastViewport(props: ComponentProps<typeof K.List<"div">>) {
  return (
    <K.List
      data-slot="toast-viewport"
      class={cn("grid gap-2", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function Toast(props: ComponentProps<typeof K.Root<"div">>) {
  return (
    <K.Root
      data-slot="toast"
      priority="low"
      class={cn(
        "flex items-center justify-between gap-2 rounded-card bg-card p-4 text-sm wrap-anywhere text-card-foreground shadow-card motion-safe:transition-[opacity,translate] motion-safe:duration-200 motion-safe:ease-out-strong motion-safe:starting:translate-y-2 motion-safe:starting:opacity-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function ToastTitle(props: ComponentProps<typeof K.Title<"div">>) {
  return (
    <K.Title
      data-slot="toast-title"
      class={cn("font-medium", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function ToastDescription(
  props: ComponentProps<typeof K.Description<"div">>,
) {
  return (
    <K.Description
      data-slot="toast-description"
      class={cn("text-muted-foreground", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function ToastClose(
  props: ComponentProps<typeof K.CloseButton<"button">>,
) {
  return (
    <K.CloseButton
      data-slot="toast-close"
      class={cn(
        "inline-flex min-h-8 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-secondary px-[13px] text-sm font-medium wrap-anywhere text-secondary-foreground disabled:opacity-40 pointer-fine:enabled:hover:bg-fill-strong pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
