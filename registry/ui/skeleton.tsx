import * as K from "@kobalte/core/skeleton"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export function Skeleton(props: ComponentProps<typeof K.Root<"div">>) {
  return (
    <K.Root
      data-slot="skeleton"
      animate={false}
      aria-hidden={props.visible ?? true}
      data-state={props.visible === false ? "ready" : "loading"}
      class={cn(
        "min-h-4 data-visible:rounded-full data-visible:bg-fill-strong data-visible:text-transparent data-visible:*:invisible",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
