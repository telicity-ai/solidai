// Behaviour adapted from @shadcn/react 0.3.1, MIT, © 2023 shadcn.
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  omit,
  onSettled,
  untrack,
  useContext,
} from "solid-js"
import { type Part, tag } from "./part.js"

export type QuestionnaireItemStatus = "unanswered" | "answered" | "skipped"
export type QuestionnaireShortcutMode = "letters" | "numbers"
export type QuestionnaireChoiceDefinition = {
  value: string
  disabled?: boolean
}
export type QuestionnaireItemDefinition = {
  name: string
  disabled?: boolean
  required?: boolean
  choices?: readonly QuestionnaireChoiceDefinition[]
}
export type QuestionnaireInputType =
  | "date"
  | "datetime-local"
  | "email"
  | "month"
  | "number"
  | "password"
  | "search"
  | "tel"
  | "text"
  | "time"
  | "url"
  | "week"
type RootProps = Part<"form"> & {
  item?: string
  defaultItem?: string
  items?: readonly QuestionnaireItemDefinition[]
  shortcuts?: QuestionnaireShortcutMode
  onItemChange?: (name: string) => void
}
type ItemProps = Part<"fieldset"> & {
  name: string
  multiple?: boolean
  invalid?: boolean
  required?: boolean
  onStatusChange?: (status: QuestionnaireItemStatus) => void
}
type ChoiceProps = Omit<Part<"label">, "onChange"> & {
  value: string
  disabled?: boolean
  checked?: boolean
  defaultChecked?: boolean
  onChange?: Part<"input">["onChange"]
}
const flag = (value: unknown) => (value ? "" : undefined)
function call<E>(
  handler:
    | ((event: E) => void)
    | { 0: (data: never, event: E) => void; 1: unknown }
    | undefined,
  event: E,
) {
  if (typeof handler === "function") handler(event)
  else if (handler) handler[0](handler[1] as never, event)
}
function shortcut(mode: QuestionnaireShortcutMode | undefined, index: number) {
  if (index < 0 || !mode) return
  return (mode === "letters" ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ" : "123456789")[
    index
  ]
}
function controls(field: HTMLFieldSetElement) {
  return Array.from(
    field.querySelectorAll<HTMLInputElement>(
      "input[data-answer]:not(:disabled)",
    ),
  )
}
const choice = (input: HTMLInputElement) =>
  input.type === "radio" || input.type === "checkbox"
const selected = (input: HTMLInputElement) =>
  choice(input) ? input.checked : !!input.value.trim() && !!input.name
function questionnaire(p: RootProps) {
  let form: HTMLFormElement
  let disposed = false
  const [fields, setFields] = createSignal<HTMLFieldSetElement[]>([])
  const [local, setLocal] = createSignal(untrack(() => p.defaultItem))
  const items = createMemo<QuestionnaireItemDefinition[]>(
    () =>
      p.items?.filter((i) => !i.disabled) ??
      fields().map((f) => ({
        name: f.name,
        required: f.hasAttribute("data-required"),
      })),
  )
  const index = () => items().findIndex((i) => i.name === (p.item ?? local()))
  const position = () => (items().length ? Math.max(0, index()) + 1 : 0)
  const current = () => items()[position() - 1]
  const active = () => fields().find((f) => f.name === current()?.name)
  const first = () => current() === items()[0],
    last = () => current() === items().at(-1)
  const status = (field: HTMLFieldSetElement): QuestionnaireItemStatus =>
    field.hasAttribute("data-skipped")
      ? "skipped"
      : controls(field).some(selected)
        ? "answered"
        : "unanswered"
  // Plain values, because refresh() reads them outside tracking and an owner may pass a store.
  const letters = createMemo(
    () =>
      new Map(
        p.items?.map((i) => [
          i.name,
          i.choices?.filter((c) => !c.disabled).map((c) => c.value),
        ]),
      ),
  )
  function refresh() {
    const [definitions, mode] = untrack(() => [letters(), p.shortcuts] as const)
    const list = Array.from(
      form.querySelectorAll<HTMLFieldSetElement>(
        "[data-question]:not(:disabled)",
      ),
    )
    setFields(list)
    for (const f of list) {
      const inputs = controls(f)
      const choices = inputs.filter(choice)
      if (!f.hasAttribute("data-skipped"))
        for (const el of inputs) {
          if (choice(el)) continue
          if (el.value.trim() && !el.hasAttribute("data-excluded"))
            el.name = f.name
          else el.removeAttribute("name")
        }
      for (const input of inputs) {
        if (choice(input)) {
          const defs = definitions.get(f.name)
          const key = shortcut(
            mode,
            defs ? defs.indexOf(input.value) : choices.indexOf(input),
          )
          if (key) input.dataset.shortcut = key
          else delete input.dataset.shortcut
        }
      }
    }
  }
  let invalidFocus = false
  function focus(field: HTMLFieldSetElement) {
    const inputs = controls(field)
    const target = invalidFocus
      ? (inputs.find((i) => selected(i) && !i.validity.valid) ??
        inputs.find((i) => !choice(i) && selected(i)) ??
        inputs[0])
      : undefined
    invalidFocus = false
    ;(target ?? field).focus()
  }
  let previous: string | undefined
  createEffect(
    () => active(),
    (field) => {
      if (!field) return
      if (previous !== undefined && previous !== field.name) focus(field)
      previous = field.name
    },
  )
  function go(name?: string, invalid = false) {
    if (!name) return
    invalidFocus = invalid
    if (name === current()?.name) {
      const field = active()
      if (field && invalid) focus(field)
      return
    }
    if (p.item === undefined) setLocal(name)
    p.onItemChange?.(name)
  }
  const nativeInvalid = (f: HTMLFieldSetElement) =>
    p.novalidate === false &&
    controls(f).some((i) => selected(i) && !i.validity.valid)
  function validate(f: HTMLFieldSetElement) {
    if (status(f) === "skipped" && !f.hasAttribute("data-required")) return true
    const valid =
      status(f) === "answered" &&
      !f.hasAttribute("data-forced-invalid") &&
      !nativeInvalid(f)
    if (!valid) {
      f.setAttribute("data-attempted", "")
      refresh()
      go(f.name, true)
    }
    return valid
  }
  function navigate(action: string) {
    const field = active()
    if (!field) return
    const pos = position() - 1
    if (action === "Previous") {
      go(items()[pos - 1]?.name)
      return
    }
    if (action === "Skip") {
      if (current()?.required) return
      field.setAttribute("data-skipped", "")
      for (const input of controls(field)) {
        if (choice(input)) input.checked = false
        input.removeAttribute("name")
      }
      refresh()
    } else if (!validate(field)) return
    if (last()) form.requestSubmit()
    else go(items()[pos + 1]?.name)
  }
  function input(event: Event) {
    const el = event.target
    if (!(el instanceof HTMLInputElement) || !el.hasAttribute("data-answer"))
      return
    const field = el.closest<HTMLFieldSetElement>("[data-question]")
    if (!field) return
    field.removeAttribute("data-skipped")
    el.removeAttribute("data-excluded")
    for (const other of controls(field)) {
      if (other !== el && !field.hasAttribute("data-multiple")) {
        if (choice(other)) other.checked = false
        else {
          other.removeAttribute("name")
          other.setAttribute("data-excluded", "")
        }
      }
      if (choice(other) || (other === el && other.value.trim()))
        other.name = field.name
      else if (other === el) other.removeAttribute("name")
    }
    refresh()
  }
  let composing = false
  function key(e: KeyboardEvent) {
    const field = active(),
      target = e.target
    if (
      e.defaultPrevented ||
      e.isComposing ||
      composing ||
      e.keyCode === 229 ||
      !field ||
      !(target instanceof HTMLElement)
    )
      return
    const inputs = controls(field)
    const answer = inputs.find((i) => i === target)
    const editing =
      target.isContentEditable ||
      target.matches(
        "textarea,select,input:not([type=radio],[type=checkbox],[type=button],[type=submit],[type=reset])",
      )
    const act = (fn: () => void) => {
      e.preventDefault()
      if (!e.repeat) fn()
    }
    if (
      e.key === "Enter" &&
      (e.ctrlKey || e.metaKey) &&
      !e.altKey &&
      !e.shiftKey
    )
      return act(() => navigate("Next"))
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === "Enter" && answer)
      return act(() => {
        if (selected(answer)) navigate("Next")
      })
    if (editing) return
    if (
      (e.key === "ArrowDown" || e.key === "ArrowUp") &&
      (target === field || answer)
    ) {
      const down = e.key === "ArrowDown"
      const next = answer
        ? inputs[
            (inputs.indexOf(answer) + (down ? 1 : -1) + inputs.length) %
              inputs.length
          ]
        : (inputs.find(selected) ?? inputs.at(down ? 0 : -1))
      if (next && !(answer?.type === "radio" && next.type === "radio")) {
        e.preventDefault()
        next.focus()
        if (next.type === "radio") next.click()
      }
      return
    }
    if (
      (e.key === "ArrowLeft" || e.key === "ArrowRight") &&
      answer?.type !== "radio"
    )
      return act(() => {
        if (e.key === "ArrowLeft") navigate("Previous")
        else if (!last() && status(field) !== "unanswered") navigate("Next")
      })
    const match = inputs.find((i) => i.dataset.shortcut === e.key.toUpperCase())
    if (match)
      act(() => {
        match.focus()
        match.click()
      })
  }
  onSettled(() => {
    const abort = new AbortController(),
      options = { signal: abort.signal }
    form.addEventListener(
      "compositionstart",
      () => {
        composing = true
      },
      options,
    )
    form.addEventListener(
      "compositionend",
      () => {
        composing = false
      },
      options,
    )
    form.addEventListener("input", input, options)
    const observer = new MutationObserver(refresh)
    observer.observe(form, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "disabled",
        "data-required",
        "data-question",
        "data-multiple",
      ],
    })
    refresh()
    return () => {
      disposed = true
      observer.disconnect()
      abort.abort()
    }
  })
  createEffect(
    () => [letters(), p.shortcuts],
    () => {
      if (form) refresh()
    },
  )
  return {
    position,
    activeStatus: () => {
      const f = active()
      return f ? status(f) : undefined
    },
    nativeInvalid,
    fields,
    current,
    items,
    first,
    last,
    status,
    navigate,
    key,
    refresh,
    shortcuts: () => p.shortcuts,
    ref: (node: HTMLFormElement) => {
      form = node
    },
    reset() {
      for (const field of fields()) {
        field.removeAttribute("data-skipped")
        field.removeAttribute("data-attempted")
      }
      go(
        items().find((i) => i.name === p.defaultItem)?.name ?? items()[0]?.name,
      )
      queueMicrotask(() => {
        if (disposed) return
        for (const field of fields())
          for (const i of controls(field)) {
            i.removeAttribute("data-excluded")
            if (choice(i) || i.value.trim()) i.name = field.name
            else i.removeAttribute("name")
          }
        refresh()
      })
    },
    valid: () =>
      items().every((item) => {
        const f = fields().find((f) => f.name === item.name)
        return f && validate(f)
      }),
  }
}
const Root = createContext<ReturnType<typeof questionnaire>>()
export function QuestionnaireRoot(p: RootProps) {
  const Tag = tag(p, "form"),
    q = questionnaire(p)
  return (
    <Root value={q}>
      <Tag
        data-slot="questionnaire"
        data-total={q.items().length}
        data-current={q.position()}
        data-first={flag(q.first())}
        data-last={flag(q.last())}
        data-shortcuts={p.shortcuts}
        novalidate
        {...omit(
          p,
          "as",
          "item",
          "items",
          "defaultItem",
          "shortcuts",
          "onItemChange",
          "ref",
          "onKeyDown",
          "onSubmit",
          "onReset",
          "novalidate",
        )}
        ref={[q.ref, p.ref]}
        onKeyDown={(e) => {
          call(p.onKeyDown, e)
          q.key(e)
        }}
        onSubmit={(e) => {
          if (!q.valid()) e.preventDefault()
          else call(p.onSubmit, e)
        }}
        onReset={(e) => {
          call(p.onReset, e)
          if (!e.defaultPrevented) q.reset()
        }}
      />
    </Root>
  )
}
export function QuestionnaireProgress(p: Part<"div">) {
  const q = useContext(Root),
    Tag = tag(p, "div")
  const total = () => q.items().length,
    pos = () => q.position()
  const label = () => (total() ? `Question ${pos()} of ${total()}` : undefined)
  return (
    <Tag
      data-slot="questionnaire-progress"
      role="progressbar"
      aria-live="polite"
      aria-label="Questionnaire progress"
      aria-valuemin={1}
      aria-valuemax={total() || undefined}
      aria-valuenow={pos() || undefined}
      aria-valuetext={label()}
      data-current={pos()}
      data-total={total()}
      data-first={flag(q.first())}
      data-last={flag(q.last())}
      {...omit(p, "as", "children")}
    >
      {p.children ?? label()}
    </Tag>
  )
}
function item(p: ItemProps) {
  const q = useContext(Root)
  const field = () => q.fields().find((f) => f.name === p.name)
  const status = createMemo(() => {
    const f = field()
    return f ? q.status(f) : "unanswered"
  })
  const invalid = () => {
    const f = field()
    return (
      !!p.invalid ||
      (!!f?.hasAttribute("data-attempted") &&
        (status() === "unanswered" || q.nativeInvalid(f)))
    )
  }
  let old: QuestionnaireItemStatus = "unanswered"
  createEffect(status, (value) => {
    if (value !== old) {
      old = value
      p.onStatusChange?.(value)
    }
  })
  const described = () =>
    [
      ...Array.from(
        field()?.querySelectorAll<HTMLElement>(
          invalid() ? "[data-description],[data-error]" : "[data-description]",
        ) ?? [],
        (el) => el.id,
      ),
      p["aria-describedby"],
    ]
      .filter(Boolean)
      .join(" ") || undefined
  return {
    q,
    p,
    invalid,
    status,
    described,
    active: () => q.current()?.name === p.name && !p.disabled,
    field,
  }
}
const Item = createContext<ReturnType<typeof item>>()
export function QuestionnaireItem(p: ItemProps) {
  const i = item(p),
    Tag = tag(p, "fieldset")
  return (
    <Item value={i}>
      <Tag
        data-slot="questionnaire-item"
        data-question={p.name}
        data-state={i.status()}
        data-status={i.status()}
        data-active={flag(i.active())}
        data-required={flag(p.required)}
        data-multiple={flag(p.multiple)}
        data-forced-invalid={flag(p.invalid)}
        data-invalid={flag(i.invalid())}
        aria-invalid={i.invalid() ? "true" : undefined}
        aria-describedby={i.described()}
        tabindex={-1}
        hidden={!i.active()}
        inert={!i.active()}
        {...omit(
          p,
          "as",
          "multiple",
          "invalid",
          "required",
          "onStatusChange",
          "aria-describedby",
        )}
      />
    </Item>
  )
}
export function QuestionnaireTitle(p: Part<"legend">) {
  const Tag = tag(p, "legend")
  return <Tag data-slot="questionnaire-title" {...omit(p, "as")} />
}
export function QuestionnaireDescription(p: Part<"p">) {
  const Tag = tag(p, "p"),
    id = createUniqueId()
  return (
    <Tag
      id={id}
      data-description=""
      data-slot="questionnaire-description"
      {...omit(p, "as")}
    />
  )
}
export function QuestionnaireError(p: Part<"p">) {
  const Tag = tag(p, "p"),
    id = createUniqueId(),
    i = useContext(Item)
  return (
    <Tag
      id={id}
      data-error=""
      data-slot="questionnaire-error"
      role={i.invalid() ? "alert" : undefined}
      hidden={!i.invalid()}
      {...omit(p, "as", "children")}
    >
      {p.children ??
        (i.p.required
          ? "Choose an answer to continue."
          : "Choose an answer or skip this question.")}
    </Tag>
  )
}
export function QuestionnaireChoices(p: Part<"div">) {
  const Tag = tag(p, "div"),
    q = useContext(Root)
  return (
    <Tag
      data-slot="questionnaire-choices"
      data-shortcuts={q.shortcuts()}
      {...omit(p, "as")}
    />
  )
}
function answer(p: ChoiceProps) {
  const i = useContext(Item)
  let node: HTMLInputElement
  const input = () => {
    i.q.fields()
    return node
  }
  const sync = (value: boolean | undefined) => {
    if (node && value !== undefined) {
      node.checked = value && !node.closest("[data-skipped]")
      i.q.refresh()
    }
  }
  createEffect(() => p.checked, sync)
  const checked = () =>
    i.status() !== "skipped" &&
    (p.checked ?? input()?.checked ?? p.defaultChecked ?? false)
  const key = () => input()?.dataset.shortcut
  return {
    i,
    p,
    checked,
    key,
    sync,
    ref: (el: HTMLInputElement) => {
      node = el
    },
    attrs: {
      get "data-checked"() {
        return flag(checked())
      },
      get "data-unchecked"() {
        return flag(!checked())
      },
      get "data-shortcut"() {
        return key()
      },
      get "data-disabled"() {
        return flag(i.p.disabled || p.disabled)
      },
      get "data-invalid"() {
        return flag(i.invalid())
      },
    },
  }
}
const Choice = createContext<ReturnType<typeof answer>>()
export function QuestionnaireChoice(p: ChoiceProps) {
  const Tag = tag(p, "label"),
    a = answer(p)
  return (
    <Choice value={a}>
      <Tag
        data-slot="questionnaire-choice"
        {...a.attrs}
        {...omit(
          p,
          "as",
          "checked",
          "defaultChecked",
          "value",
          "disabled",
          "onChange",
        )}
      />
    </Choice>
  )
}
export function QuestionnaireChoiceInput(
  p: Omit<
    Part<"input">,
    | "type"
    | "checked"
    | "name"
    | "value"
    | "disabled"
    | "required"
    | "defaultChecked"
  >,
) {
  const Tag = tag(p, "input"),
    a = useContext(Choice),
    id = createUniqueId()
  return (
    <Tag
      data-slot="questionnaire-choice-input"
      data-answer=""
      id={id}
      {...a.attrs}
      type={a.i.p.multiple ? "checkbox" : "radio"}
      name={a.i.status() === "skipped" ? undefined : a.i.p.name}
      value={a.p.value}
      disabled={!!a.i.p.disabled || a.p.disabled}
      defaultChecked={a.p.checked ?? a.p.defaultChecked}
      ref={[a.ref, p.ref]}
      aria-invalid={a.i.invalid() ? "true" : undefined}
      aria-keyshortcuts={a.key()}
      {...omit(p, "as", "onChange", "ref")}
      onChange={(e) => {
        call(p.onChange, e)
        call(a.p.onChange, e)
        if (a.p.checked !== undefined)
          queueMicrotask(() => {
            if (e.target.isConnected) a.sync(a.p.checked)
          })
      }}
    />
  )
}
export function QuestionnaireChoiceLabel(p: Part<"span">) {
  const Tag = tag(p, "span")
  return <Tag data-slot="questionnaire-choice-label" {...omit(p, "as")} />
}
export function QuestionnaireChoiceShortcut(p: Part<"span">) {
  const Tag = tag(p, "span"),
    a = useContext(Choice)
  return (
    <Tag
      data-slot="questionnaire-choice-shortcut"
      aria-hidden="true"
      hidden={!a.key()}
      {...omit(p, "as", "children")}
    >
      {p.children ?? a.key()}
    </Tag>
  )
}
export function QuestionnaireInput(
  p: Omit<Part<"input">, "type" | "name" | "form"> & {
    type?: QuestionnaireInputType
  },
) {
  const Tag = tag(p, "input"),
    i = useContext(Item),
    id = createUniqueId()
  let node: HTMLInputElement
  createEffect(
    () => p.value,
    () => {
      if (node) i.q.refresh()
    },
  )
  const filled = () => {
    i.q.fields()
    return !!String(p.value ?? node?.value ?? p.defaultValue ?? "").trim()
  }
  return (
    <Tag
      data-slot="questionnaire-input"
      data-answer=""
      id={id}
      type="text"
      aria-invalid={i.invalid() ? "true" : undefined}
      data-filled={flag(filled())}
      data-empty={flag(!filled())}
      {...omit(p, "as", "ref")}
      ref={[
        (el: HTMLInputElement) => {
          node = el
        },
        p.ref,
      ]}
    />
  )
}
function navigation(action: "Previous" | "Next" | "Submit" | "Skip") {
  return function Navigation(p: Part<"button">) {
    const Tag = tag(p, "button"),
      q = useContext(Root)
    const visible = () =>
      !!q.current() &&
      (action === "Previous"
        ? !q.first()
        : action === "Skip"
          ? !q.current()?.required
          : action === "Next"
            ? !q.last()
            : q.last())
    return (
      <Tag
        data-slot={`questionnaire-${action.toLowerCase()}`}
        type={action === "Submit" ? "submit" : "button"}
        data-status={q.activeStatus()}
        aria-keyshortcuts={
          visible() && (action === "Next" || action === "Submit")
            ? "Enter"
            : undefined
        }
        data-visible={flag(visible())}
        data-hidden={flag(!visible())}
        hidden={!visible()}
        inert={!visible()}
        {...omit(p, "as", "children", "onClick")}
        onClick={(e) => {
          call(p.onClick, e)
          if (!e.defaultPrevented && visible() && action !== "Submit")
            q.navigate(action)
        }}
      >
        {p.children ?? action}
      </Tag>
    )
  }
}
export const QuestionnairePrevious = navigation("Previous")
export const QuestionnaireNext = navigation("Next")
export const QuestionnaireSkip = navigation("Skip")
export const QuestionnaireSubmit = navigation("Submit")
