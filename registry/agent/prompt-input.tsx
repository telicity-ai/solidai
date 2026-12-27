import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { ArrowUp, Square } from "lucide"
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  omit,
  Show,
  untrack,
  useContext,
} from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"

type Form = ComponentProps<"form">
export type PromptInputProps = Omit<Form, "onSubmit"> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  status?: "ready" | "submitted" | "streaming" | "error"
  // biome-ignore lint/suspicious/noConfusingVoidType: Both synchronous and asynchronous submissions are supported.
  onSubmit: (text: string) => void | Promise<unknown>
  onFormSubmit?: Form["onSubmit"]
  onSubmitError?: (error: unknown, text: string) => void
  onStop?: () => void
  disabled?: boolean
  disabledReason?: string
  errorLabel?: string
  restoreLabel?: string
}
const Context = createContext<{
  value: () => string
  change: (text: string) => void
  stop: () => boolean
  blocked: () => boolean
  description: () => string | undefined
}>()
export function PromptInput(props: PromptInputProps) {
  const [draft, setDraft] = createSignal(
    untrack(() => props.defaultValue ?? ""),
  )
  const [failed, setFailed] = createSignal<string[]>([])
  const [error, setError] = createSignal(false)
  const reason = createUniqueId()
  const value = () => props.value ?? draft()
  function change(text: string) {
    if (props.value === undefined) setDraft(text)
    props.onValueChange?.(text)
  }
  const stop = createMemo(
    () =>
      !!props.onStop &&
      (props.status === "submitted" || props.status === "streaming") &&
      !value().trim(),
  )
  const blocked = () => !stop() && (!!props.disabled || !value().trim())
  const description = () => (props.disabled && !stop() ? reason : undefined)
  // A double press on Send must not land on Stop.
  let until = 0
  createEffect(
    stop,
    (next) => {
      if (next) until = performance.now() + 300
    },
    { defer: true },
  )
  function restore(text: string) {
    change([text, value()].filter((part) => part.trim()).join("\n\n"))
    setFailed((list) => list.filter((item) => item !== text))
    setError(false)
  }
  async function send(form: HTMLFormElement) {
    if (blocked() || (stop() && performance.now() < until)) return
    form.querySelector("textarea")?.focus()
    if (stop()) {
      props.onStop?.()
      return
    }
    const text = value()
    setError(false)
    try {
      const result = props.onSubmit(text)
      change("")
      await result
    } catch (error) {
      setError(true)
      if (!value()) {
        change(text)
        await Promise.resolve()
        if (!value()) setFailed((list) => [...list, text])
      } else if (value() !== text) setFailed((list) => [...list, text])
      props.onSubmitError?.(error, text)
    }
  }
  return (
    <Context value={{ value, change, stop, blocked, description }}>
      <form
        data-slot="prompt-input"
        data-state={props.status ?? "ready"}
        class={cn(
          "min-w-0 rounded-card bg-card p-4 text-sm leading-5 text-card-foreground shadow-card focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-foreground",
          props.class as ClassValue,
        )}
        {...omit(
          props,
          "class",
          "children",
          "value",
          "defaultValue",
          "onValueChange",
          "status",
          "onSubmit",
          "onFormSubmit",
          "onSubmitError",
          "onStop",
          "disabled",
          "disabledReason",
          "errorLabel",
          "restoreLabel",
        )}
        onSubmit={(event) => {
          const handler = props.onFormSubmit
          if (typeof handler === "function") handler(event)
          else if (handler) handler[0](handler[1], event)
          if (event.defaultPrevented) return
          event.preventDefault()
          void send(event.currentTarget)
        }}
      >
        <Show when={props.disabled}>
          <p id={reason} class="mb-2 wrap-anywhere text-muted-foreground">
            {props.disabledReason ??
              "Sending is unavailable. You can still write."}
          </p>
        </Show>
        <div role="status" class="text-failure wrap-anywhere">
          <Show when={error() || failed().length}>
            {props.errorLabel ?? "Could not send."}
          </Show>
        </div>
        <For each={failed()}>
          {(text) => (
            <div class="mb-2 flex items-start gap-2">
              <p class="min-w-0 flex-1 whitespace-pre-wrap wrap-anywhere">
                {text}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => restore(text)}
              >
                {props.restoreLabel ?? "Restore"}
              </Button>
            </div>
          )}
        </For>
        {props.children ?? (
          <>
            <PromptInputTextarea />
            <PromptInputActions>
              <PromptInputSubmit />
            </PromptInputActions>
          </>
        )}
      </form>
    </Context>
  )
}
export function PromptInputTextarea(
  props: Omit<ComponentProps<"textarea">, "value" | "defaultValue">,
) {
  const c = useContext(Context)
  return (
    <textarea
      data-slot="prompt-input-textarea"
      rows={2}
      aria-label="Message the agent"
      placeholder="Ask for a change"
      class={cn(
        "block min-h-11 max-h-60 w-full resize-none field-sizing-content bg-transparent text-sm leading-5 outline-none placeholder:text-muted-foreground pointer-coarse:text-base",
        props.class as ClassValue,
      )}
      {...omit(props, "class", "onInput", "onKeyDown", "aria-describedby")}
      aria-describedby={
        [props["aria-describedby"], c.description()]
          .filter(Boolean)
          .join(" ") || undefined
      }
      value={c.value()}
      onInput={(event) => {
        const handler = props.onInput
        if (typeof handler === "function") handler(event)
        else if (handler) handler[0](handler[1], event)
        const field = event.currentTarget
        if (!event.defaultPrevented) c.change(field.value)
        queueMicrotask(() => {
          if (field.value !== c.value()) field.value = c.value()
        })
      }}
      onKeyDown={(event) => {
        const handler = props.onKeyDown
        if (typeof handler === "function") handler(event)
        else if (handler) handler[0](handler[1], event)
        if (
          event.defaultPrevented ||
          event.key !== "Enter" ||
          event.shiftKey ||
          event.isComposing ||
          event.keyCode === 229
        )
          return
        event.preventDefault()
        // Enter sends. Stopping work takes a deliberate press on the button.
        if (!event.repeat && !c.stop())
          event.currentTarget.form?.requestSubmit()
      }}
    />
  )
}
export function PromptInputActions(props: ComponentProps<"div">) {
  return (
    <div
      data-slot="prompt-input-actions"
      class={cn(
        "mt-2 flex flex-wrap items-center gap-2",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function PromptInputSubmit(
  props: ComponentProps<typeof Button> & {
    sendLabel?: string
    stopLabel?: string
  },
) {
  const c = useContext(Context)
  return (
    <Button
      type="submit"
      variant="default"
      size="icon"
      aria-label={
        c.stop() ? (props.stopLabel ?? "Stop") : (props.sendLabel ?? "Send")
      }
      aria-describedby={c.description()}
      class={cn("ml-auto", props.class as ClassValue)}
      {...omit(
        props,
        "class",
        "sendLabel",
        "stopLabel",
        "disabled",
        "children",
      )}
      disabled={props.disabled || c.blocked()}
      data-slot="prompt-input-submit"
      data-state={c.stop() ? "stop" : "send"}
    >
      {props.children ?? (
        <Icon
          icon={c.stop() ? Square : ArrowUp}
          class={c.stop() ? "size-3 fill-current" : undefined}
        />
      )}
    </Button>
  )
}
