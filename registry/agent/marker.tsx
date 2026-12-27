import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"

export function Marker(
  props: ComponentProps<"div"> & { variant?: "plain" | "separator" },
) {
  return (
    <div
      data-slot="marker"
      data-variant={props.variant ?? "plain"}
      class={cn(
        "flex items-center justify-center gap-2 text-center text-sm leading-5 wrap-anywhere text-muted-foreground",
        props.variant === "separator" &&
          "before:flex-1 before:border-t before:border-border after:flex-1 after:border-t after:border-border",
        props.class as ClassValue,
      )}
      {...omit(props, "class", "variant")}
    />
  )
}
