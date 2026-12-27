import type { ComponentProps } from "@solidjs/web"
import type { Question as Item, StepState } from "@solidual/core"
import * as Q from "@solidual/primitives/questionnaire"
import type { ClassValue } from "clsx"
import { Check, Circle, Square } from "lucide"
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  omit,
  Show,
} from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Icon } from "~/registry/ui/icon"

type Answers = Record<string, string[]>
export type QuestionProps = Omit<
  ComponentProps<"form">,
  "children" | "onSubmit"
> & {
  questions: Item[]
  state: StepState
  answers?: Answers
  onSubmit: (answers: Answers) => void | Promise<void>
  onSkip?: () => void
  labels?: Partial<
    Record<
      | StepState
      | "previous"
      | "skip"
      | "next"
      | "submit"
      | "other"
      | "skipped"
      | "submitted"
      | "error"
      | "chosen",
      string
    >
  >
}
const choice =
  "flex min-h-9 min-w-0 items-center gap-2 rounded-option bg-muted px-3 py-2"
const nav =
  "relative h-8 cursor-pointer rounded-full px-3 font-medium after:absolute after:inset-x-0 after:-inset-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-2"
export function Question(p: QuestionProps) {
  // A new set of questions, or a new wait, starts over.
  const ids = createMemo(() => JSON.stringify(p.questions.map((q) => q.id)))
  const waiting = createMemo(() => p.state === "waiting")
  type Attempt = { ids: string; answers: Answers }
  const [submitted, setSubmitted] = createSignal<Attempt>()
  const [failed, setFailed] = createSignal<Attempt>()
  const own = (attempt: Attempt | undefined) =>
    attempt?.ids === ids() ? attempt.answers : undefined
  const answers = () => p.answers ?? own(submitted())
  let lock: Attempt | undefined
  createEffect(
    waiting,
    (value) => {
      if (!value) return
      lock = undefined
      setSubmitted(undefined)
      setFailed(undefined)
    },
    { defer: true },
  )
  async function send(result: Answers) {
    const attempt = { ids: ids(), answers: result }
    lock = attempt
    setFailed(undefined)
    setSubmitted(attempt)
    try {
      if (p.onSkip && !Object.values(result).some((list) => list.length))
        p.onSkip()
      else await p.onSubmit(result)
    } catch {
      if (lock !== attempt) return
      lock = undefined
      setSubmitted(undefined)
      setFailed(attempt)
    }
  }
  const single = () =>
    p.questions.length === 1 &&
    !p.questions[0]?.multiple &&
    !p.questions[0]?.allowOther
  const active = () => !answers() && waiting() && p.questions.length > 0
  const locked = () => lock?.ids === ids()
  const status = () => {
    const sent = answers()
    if (sent && !Object.values(sent).some((list) => list.length))
      return p.labels?.skipped ?? "Skipped"
    if (sent && waiting()) return p.labels?.submitted ?? "Submitted"
    return p.labels?.[p.state] ?? p.state[0]?.toUpperCase() + p.state.slice(1)
  }
  let moving = false
  function keyboard(e: KeyboardEvent) {
    if (
      !single() ||
      e.defaultPrevented ||
      e.isComposing ||
      e.keyCode === 229 ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return
    const el = e.target
    if (!(el instanceof HTMLInputElement || el instanceof HTMLFieldSetElement))
      return
    if (e.key === "Enter" && el instanceof HTMLInputElement) {
      e.preventDefault()
      if (!e.repeat) el.click()
    } else if (
      ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)
    ) {
      // Native arrow selection can dispatch the same zero-detail click as a screen reader.
      e.preventDefault()
      const inputs = Array.from(
        el.form?.querySelectorAll<HTMLInputElement>("input[type=radio]") ?? [],
      )
      const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1
      const start =
        el instanceof HTMLInputElement
          ? inputs.indexOf(el)
          : step === 1
            ? -1
            : 0
      const next = inputs.at((start + step) % inputs.length)
      next?.focus()
      moving = true
      try {
        next?.click()
      } finally {
        moving = false
      }
    }
  }
  function select(e: MouseEvent) {
    if (
      !single() ||
      moving ||
      e.defaultPrevented ||
      !(e.target instanceof HTMLInputElement)
    )
      return
    const form = e.target.form
    queueMicrotask(() => {
      if (form?.isConnected && !e.defaultPrevented && active() && !locked())
        form.requestSubmit()
    })
  }
  return (
    <Q.QuestionnaireRoot
      data-slot="question"
      tabindex={-1}
      data-state={p.state}
      class={cn(
        "min-w-0 text-sm wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-4",
        p.class as ClassValue,
      )}
      {...omit(
        p,
        "questions",
        "state",
        "answers",
        "onSubmit",
        "onSkip",
        "labels",
        "onKeyDown",
        "class",
      )}
      shortcuts="letters"
      items={p.questions.map((q) => ({ name: q.id, choices: q.options }))}
      onKeyDown={(e) => {
        const handler = p.onKeyDown
        if (typeof handler === "function") handler(e)
        else if (handler) handler[0](handler[1] as never, e)
        keyboard(e)
      }}
      onSubmit={(e) => {
        if (e.defaultPrevented) return
        e.preventDefault()
        if (locked() || !active()) return
        const data = new FormData(e.currentTarget)
        const result = Object.fromEntries(
          p.questions.map((q) => [q.id, data.getAll(q.id).map(String)]),
        )
        // The focused control is about to go away.
        if (e.currentTarget.contains(document.activeElement))
          e.currentTarget.focus({ preventScroll: true })
        void send(result)
      }}
    >
      <Show
        when={active()}
        fallback={
          <div class="grid gap-3">
            <For each={p.questions} keyed={(q) => q.id}>
              {(q, i) => {
                const picked = () => answers()?.[q().id] ?? []
                const rows = () => [
                  ...q().options,
                  ...picked()
                    .filter((v) => !q().options.some((o) => o.value === v))
                    .map((value) => ({ value, label: value })),
                ]
                return (
                  <div class="grid gap-1.5">
                    <div class="mb-1.5 flex items-baseline gap-2">
                      <span class="min-w-0 flex-1 font-medium">
                        {q().title}
                      </span>
                      <Show when={i() === 0}>
                        <span role="status" class="text-muted-foreground">
                          {status()}
                        </span>
                      </Show>
                    </div>
                    <For each={rows()} keyed={(o) => o.value}>
                      {(o) => (
                        <span
                          data-chosen={
                            picked().includes(o().value) ? "" : undefined
                          }
                          class={cn(
                            choice,
                            picked().includes(o().value)
                              ? "bg-foreground text-background"
                              : "text-muted-foreground",
                          )}
                        >
                          <Icon
                            icon={
                              picked().includes(o().value)
                                ? Check
                                : q().multiple
                                  ? Square
                                  : Circle
                            }
                          />
                          <span>
                            <Show when={picked().includes(o().value)}>
                              <span class="sr-only">
                                {p.labels?.chosen ?? "Your answer"}{" "}
                              </span>
                            </Show>
                            {o().label}
                          </span>
                        </span>
                      )}
                    </For>
                  </div>
                )
              }}
            </For>
          </div>
        }
      >
        <For each={p.questions} keyed={(q) => q.id}>
          {(q) => (
            <Q.QuestionnaireItem
              name={q().id}
              multiple={q().multiple}
              class="min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Q.QuestionnaireTitle class="mb-3 font-medium">
                <span role="status">{q().title}</span>
              </Q.QuestionnaireTitle>
              <Show when={q().description}>
                <Q.QuestionnaireDescription class="mb-2">
                  {q().description}
                </Q.QuestionnaireDescription>
              </Show>
              <Q.QuestionnaireChoices class="grid gap-1.5 [&:has(:checked)>label:not(:has(:checked))]:opacity-50">
                <For each={q().options} keyed={(o) => o.value}>
                  {(o) => (
                    <Q.QuestionnaireChoice
                      value={o().value}
                      defaultChecked={own(failed())?.[q().id]?.includes(
                        o().value,
                      )}
                      class={cn(
                        choice,
                        "group cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground has-checked:bg-foreground has-checked:text-background",
                      )}
                    >
                      <Q.QuestionnaireChoiceInput
                        class="sr-only"
                        onClick={select}
                      />
                      <Icon
                        icon={q().multiple ? Square : Circle}
                        class="group-has-checked:hidden"
                      />
                      <Icon
                        icon={Check}
                        class="hidden group-has-checked:block"
                      />
                      <span>
                        {o().label}
                        <Show when={o().description}>
                          <span class="block text-xs">{o().description}</span>
                        </Show>
                      </span>
                      <Q.QuestionnaireChoiceShortcut class="ml-auto font-mono text-xs" />
                    </Q.QuestionnaireChoice>
                  )}
                </For>
                <Show when={q().allowOther}>
                  <Q.QuestionnaireInput
                    class={cn(
                      choice,
                      "w-full focus-visible:outline-2 focus-visible:outline-offset-2",
                    )}
                    defaultValue={own(failed())?.[q().id]?.find(
                      (v) => !q().options.some((o) => o.value === v),
                    )}
                    aria-label={p.labels?.other ?? "Something else"}
                    placeholder={p.labels?.other ?? "Something else"}
                  />
                </Show>
              </Q.QuestionnaireChoices>
              <Q.QuestionnaireError class="mt-2 text-failure" />
            </Q.QuestionnaireItem>
          )}
        </For>
        <Show when={own(failed())}>
          <p role="alert" class="mt-3 text-failure">
            {p.labels?.error ?? "Could not send. Try again"}
          </p>
        </Show>
        <div class="mt-3 flex flex-wrap justify-end gap-2 empty:hidden">
          <Show when={p.questions.length > 1}>
            <Q.QuestionnairePrevious class={nav}>
              {p.labels?.previous}
            </Q.QuestionnairePrevious>
          </Show>
          <Show when={p.onSkip}>
            <Q.QuestionnaireSkip class={nav}>
              {p.labels?.skip}
            </Q.QuestionnaireSkip>
          </Show>
          <Show when={!single()}>
            <Q.QuestionnaireNext
              class={cn(nav, "bg-primary text-primary-foreground")}
            >
              {p.labels?.next}
            </Q.QuestionnaireNext>
            <Q.QuestionnaireSubmit
              class={cn(nav, "bg-primary text-primary-foreground")}
            >
              {p.labels?.submit}
            </Q.QuestionnaireSubmit>
          </Show>
        </div>
      </Show>
    </Q.QuestionnaireRoot>
  )
}
