import { type ComponentProps, Dynamic } from "@solidjs/web"
import type { ClassValue } from "clsx"
import type { IconNode } from "lucide"
import { For, omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export function Icon(
  props: Omit<ComponentProps<"svg">, "children"> & { icon: IconNode },
) {
  const rest = omit(props, "icon", "class")
  return (
    <svg
      data-slot="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.9"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class={cn("size-4 shrink-0", props.class as ClassValue)}
      {...rest}
    >
      <For each={props.icon}>
        {([tag, attrs]) => <Dynamic component={tag as "path"} {...attrs} />}
      </For>
    </svg>
  )
}
