import * as K from "@kobalte/core/button"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"

const variants = {
  default:
    "bg-primary text-primary-foreground pointer-fine:enabled:hover:bg-primary-hover",
  outline:
    "bg-card text-card-foreground shadow-control pointer-fine:enabled:hover:bg-muted",
  soft: "bg-secondary text-secondary-foreground pointer-fine:enabled:hover:bg-fill-strong",
  ghost: "text-foreground pointer-fine:enabled:hover:bg-muted",
}
const sizes = {
  default: "h-8 rounded-[16px] px-[13px] text-sm",
  lg: "h-10 rounded-[20px] px-[18px] text-[15px]",
  icon: "size-8 rounded-[16px] disabled:opacity-35",
}
export type ButtonProps = ComponentProps<typeof K.Root<"button">> & {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
}
export function Button(props: ButtonProps) {
  return (
    <K.Root
      data-slot="button"
      data-state={props.disabled ? "disabled" : "enabled"}
      class={cn(
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground relative after:absolute after:-inset-y-1.5 after:inset-x-0 inline-flex cursor-pointer items-center justify-center gap-1.5 font-medium leading-5 disabled:cursor-default disabled:opacity-40 motion-safe:enabled:active:scale-[.97] motion-safe:[transition:scale_160ms_var(--ease-out-strong),background-color_150ms_ease,opacity_150ms_ease]",
        variants[props.variant ?? (props.size === "icon" ? "soft" : "default")],
        sizes[props.size ?? "default"],
        props.class as ClassValue,
      )}
      {...omit(props, "class", "variant", "size")}
    />
  )
}
