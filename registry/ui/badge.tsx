import * as K from "@kobalte/core/badge"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"

const variants = {
  neutral:
    "bg-muted text-[color:var(--badge-ink,color-mix(in_srgb,var(--muted-foreground)_90%,var(--foreground)))]",
  waiting: "bg-waiting-tint text-waiting",
  failed: "bg-failure-tint text-failure",
}
export function Badge(
  props: ComponentProps<typeof K.Root<"span">> & {
    variant?: keyof typeof variants
  },
) {
  return (
    <K.Root
      data-slot="badge"
      data-state={props.variant ?? "neutral"}
      class={cn(
        "inline-flex rounded-[10px] px-2 text-xs font-medium leading-5",
        variants[props.variant ?? "neutral"],
        props.class as ClassValue,
      )}
      {...omit(props, "class", "variant")}
    />
  )
}
