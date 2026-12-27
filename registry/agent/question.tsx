import type { ComponentProps } from "@solidjs/web"
import type { Question as Item, StepState } from "@solidual/core"
import * as Q from "@solidual/primitives/questionnaire"
import type { ClassValue } from "clsx"
import { Check, Circle, Square } from "lucide"
import { createSignal, For, omit, Show } from "solid-js"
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
  onSubmit: (answers: Answers) => void
  onSkip?: () => void
  labels?: Partial<
    Record<
      StepState | "previous" | "skip" | "next" | "submit" | "other" | "skipped",
      string
    >
  >
}
const choice =
  "flex min-h-9 min-w-0 items-center gap-2 rounded-option bg-muted px-3 py-2"
const nav =
  "relative h-8 cursor-pointer rounded-full px-3 font-medium after:absolute after:inset-x-0 after:-inset-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-2"
export function Question(p: QuestionProps) {
  const [submitted, setSubmitted] = createSignal<Answers>()
  const answers = () => p.answers ?? submitted()
  const single = () =>
    p.questions.length === 1 &&
    !p.questions[0]?.multiple &&
    !p.questions[0]?.allowOther
  const active = () =>
    !answers() && p.state === "waiting" && p.questions.length > 0
  let locked = false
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
      if (form?.isConnected && !e.defaultPrevented && active() && !locked)
        form.requestSubmit()
    })
  }
  return (
    <Q.QuestionnaireRoot
      data-slot="question"
      data-state={p.state}
      class={cn("min-w-0 text-sm wrap-anywhere", p.class as ClassValue)}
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
        if (locked || !active()) return
        locked = true
        const data = new FormData(e.currentTarget)
        const result = Object.fromEntries(
          p.questions.map((q) => [q.id, data.getAll(q.id).map(String)]),
        )
        setSubmitted(result)
        p.onSubmit(result)
      }}
    >
      <Show
        when={active()}
        fallback={
          <div class="grid gap-3">
            <div role="status">
              {p.labels?.[p.state] ??
                (answers() && p.state === "waiting"
                  ? "Submitted"
                  : p.state[0]?.toUpperCase() + p.state.slice(1))}
            </div>
            <For each={p.questions} keyed={(q) => q.id}>
              {(q) => (
                <div class="grid gap-1.5">
                  <span class="font-medium">{q().title}</span>
                  <For
                    each={answers()?.[q().id]}
                    fallback={
                      answers() ? (p.labels?.skipped ?? "Skipped") : null
                    }
                  >
                    {(value) => (
                      <span class={cn(choice, "bg-foreground text-background")}>
                        {q().options.find((o) => o.value === value)?.label ??
                          value}
                      </span>
                    )}
                  </For>
                </div>
              )}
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
                    aria-label={p.labels?.other ?? "Something else"}
                    placeholder={p.labels?.other ?? "Something else"}
                  />
                </Show>
              </Q.QuestionnaireChoices>
              <Q.QuestionnaireError class="mt-2 text-failure" />
            </Q.QuestionnaireItem>
          )}
        </For>
        <div class="mt-3 flex flex-wrap justify-end gap-2 empty:hidden">
          <Show when={p.questions.length > 1}>
            <Q.QuestionnairePrevious class={nav}>
              {p.labels?.previous}
            </Q.QuestionnairePrevious>
          </Show>
          <Show when={p.onSkip}>
            <Q.QuestionnaireSkip class={nav} onClick={() => p.onSkip?.()}>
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
