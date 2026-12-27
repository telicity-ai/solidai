import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
import { Textarea } from "~/registry/ui/textarea"
export function InputGroup(props: ComponentProps<"fieldset">) {
  return (
    <fieldset
      data-slot="input-group"
      class={cn(
        "grid min-w-0 gap-3 rounded-card bg-card p-4 text-card-foreground shadow-card focus-within:shadow-focus",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function InputGroupAddon(props: ComponentProps<"div">) {
  return (
    <div
      data-slot="input-group-addon"
      class={cn("flex items-center gap-2", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function InputGroupText(props: ComponentProps<"span">) {
  return (
    <span
      data-slot="input-group-text"
      class={cn("text-sm text-muted-foreground", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function InputGroupButton(props: ComponentProps<typeof Button>) {
  return (
    <Button
      data-slot="input-group-button"
      class={cn("shrink-0", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function InputGroupInput(props: ComponentProps<"input">) {
  return (
    <input
      data-slot="input-group-input"
      class={cn(
        "min-w-0 text-sm outline-none pointer-coarse:text-base",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function InputGroupTextarea(props: ComponentProps<typeof Textarea>) {
  return (
    <Textarea
      data-slot="input-group-textarea"
      class={cn("focus-visible:outline-none", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
