import * as K from "@kobalte/core/text-field"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"

type Props = Omit<
  ComponentProps<typeof K.TextArea<"textarea">>,
  "value" | "onChange" | "disabled" | "required" | "name" | "id"
> &
  K.TextFieldRootOptions
export function Textarea(props: Props) {
  return (
    <K.Root
      class="min-w-0"
      data-slot="textarea-root"
      value={props.value}
      defaultValue={props.defaultValue}
      onChange={props.onChange}
      name={props.name}
      disabled={props.disabled}
      required={props.required}
      readOnly={props.readOnly}
      validationState={props.validationState}
    >
      <K.TextArea
        data-slot="textarea"
        data-state={
          props.disabled
            ? "disabled"
            : props.readOnly
              ? "readonly"
              : (props.validationState ?? "enabled")
        }
        class={cn(
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground block min-h-11 w-full resize-none field-sizing-content bg-transparent text-sm leading-5 pointer-coarse:text-[16px] placeholder:text-muted-foreground",
          props.class as ClassValue,
        )}
        {...omit(
          props,
          "class",
          "value",
          "defaultValue",
          "onChange",
          "name",
          "disabled",
          "required",
          "readOnly",
          "validationState",
        )}
      />
    </K.Root>
  )
}
