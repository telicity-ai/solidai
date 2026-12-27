import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export function Kbd(props: ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      class={cn(
        "inline-flex rounded-[6px] bg-card px-1.5 font-sans text-xs font-medium leading-5 text-muted-foreground ring ring-border",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function KbdGroup(props: ComponentProps<"span">) {
  return (
    <span
      data-slot="kbd-group"
      class={cn("inline-flex items-center gap-1", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
