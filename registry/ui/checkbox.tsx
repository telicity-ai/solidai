import * as K from "@kobalte/core/checkbox"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { Check, Minus } from "lucide"
import { createSignal, omit, Show, untrack } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Icon } from "~/registry/ui/icon"
export function Checkbox(
  props: Omit<
    ComponentProps<typeof K.Root<"div">>,
    "aria-label" | "aria-labelledby" | "children"
  > & {
    children?: import("solid-js").Element
    "aria-label"?: string
    "aria-labelledby"?: string
  },
) {
  const [checked, setChecked] = createSignal(
    untrack(() => props.defaultChecked ?? false),
  )
  const current = () => props.checked ?? checked()
  return (
    <K.Root
      data-slot="checkbox"
      checked={current()}
      onChange={(v) => {
        setChecked(v)
        props.onChange?.(v)
      }}
      data-state={
        props.indeterminate
          ? "indeterminate"
          : current()
            ? "checked"
            : "unchecked"
      }
      class={cn(
        "inline-flex items-center gap-2 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(
        props,
        "class",
        "checked",
        "defaultChecked",
        "onChange",
        "aria-label",
        "aria-labelledby",
        "children",
      )}
    >
      <CheckboxInput
        aria-label={props["aria-label"]}
        aria-labelledby={props["aria-labelledby"]}
      />
      <CheckboxControl>
        <CheckboxIndicator>
          <Icon icon={props.indeterminate ? Minus : Check} />
        </CheckboxIndicator>
      </CheckboxControl>
      <Show when={props.children}>
        {(label) => <CheckboxLabel>{label()}</CheckboxLabel>}
      </Show>
    </K.Root>
  )
}
export function CheckboxInput(props: ComponentProps<typeof K.Input<"input">>) {
  const state = useCheckboxState()
  return (
    <K.Input
      data-slot="checkbox-input"
      data-state={state()}
      class={cn("sr-only", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function CheckboxControl(
  props: ComponentProps<typeof K.Control<"div">>,
) {
  const state = useCheckboxState()
  return (
    <K.Control
      data-slot="checkbox-control"
      data-state={state()}
      class={cn(
        "grid size-4 shrink-0 place-items-center rounded-[4px] ring ring-muted-foreground data-checked:bg-primary data-indeterminate:bg-primary",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function CheckboxIndicator(
  props: ComponentProps<typeof K.Indicator<"div">>,
) {
  const state = useCheckboxState()
  return (
    <K.Indicator
      data-slot="checkbox-indicator"
      data-state={state()}
      class={cn("text-primary-foreground", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function CheckboxLabel(props: ComponentProps<typeof K.Label<"label">>) {
  const state = useCheckboxState()
  return (
    <K.Label
      data-slot="checkbox-label"
      data-state={state()}
      class={cn("wrap-anywhere", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}

function useCheckboxState() {
  const ctx = K.useCheckboxContext()
  return () =>
    ctx.indeterminate()
      ? "indeterminate"
      : ctx.checked()
        ? "checked"
        : "unchecked"
}
