import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export function ScrollArea(props: ComponentProps<"section">) {
  return (
    <section
      data-slot="scroll-area"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to scroll overflowing text.
      tabindex="0"
      class={cn(
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground overflow-auto [scrollbar-width:thin] [&:not(:focus-visible)]:[mask-image:linear-gradient(transparent,currentColor_6px,currentColor_calc(100%-6px),transparent)] py-1.5",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
