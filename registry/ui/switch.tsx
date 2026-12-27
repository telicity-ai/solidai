import * as K from "@kobalte/core/switch"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export function Switch(props: ComponentProps<typeof K.Root<"div">>) {
  return (
    <K.Root
      data-slot="switch"
      class={cn(
        "inline-flex min-h-11 items-center gap-2 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function SwitchControl(props: ComponentProps<typeof K.Control<"div">>) {
  return (
    <K.Control
      data-slot="switch-control"
      data-state={K.useSwitchContext().checked() ? "checked" : "unchecked"}
      class={cn(
        "relative after:absolute after:-inset-y-3 after:-inset-x-1 flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full bg-muted-foreground p-0.5 data-checked:bg-primary",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function SwitchThumb(props: ComponentProps<typeof K.Thumb<"div">>) {
  return (
    <K.Thumb
      data-slot="switch-thumb"
      data-state={K.useSwitchContext().checked() ? "checked" : "unchecked"}
      class={cn(
        "size-4 rounded-full bg-primary-foreground data-checked:translate-x-4 motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out-strong",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function SwitchInput(props: ComponentProps<typeof K.Input<"input">>) {
  return (
    <K.Input
      data-slot="switch-input"
      data-state={K.useSwitchContext().checked() ? "checked" : "unchecked"}
      class={cn("sr-only", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function SwitchLabel(props: ComponentProps<typeof K.Label<"label">>) {
  return (
    <K.Label
      data-slot="switch-label"
      class={cn("cursor-pointer wrap-anywhere", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
