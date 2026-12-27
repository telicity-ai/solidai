import { render } from "@solidjs/web"
import axe from "axe-core"
import { type Element as Child, createSignal, flush } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { userEvent as user } from "vitest/browser"
import * as Q from "../src/questionnaire"
import { MessagesExample, QuestionsExample } from "./examples"

let host: HTMLElement, dispose: () => void
function required<T>(value: T | null | undefined) {
  if (value == null) throw new Error("Missing fixture element")
  return value
}
function mount(fn: () => Child) {
  host = document.body.appendChild(document.createElement("main"))
  dispose = render(fn, host)
  flush()
  return required(host.querySelector("form"))
}
afterEach(() => {
  dispose()
  host.remove()
})
test("keyboard validation, focus, FormData and reset", async () => {
  const answer = vi.fn()
  const form = mount(() => <QuestionsExample onAnswer={answer} />)
  const [one, two] = form.querySelectorAll("fieldset"),
    [a, b, x, y, text] = form.querySelectorAll("input")
  expect(two?.inert && two.hidden).toBe(true)
  await user.keyboard("{Tab}{Control>}{Enter}{/Control}")
  expect(document.activeElement).toBe(a)
  expect(one?.getAttribute("aria-invalid")).toBe("true")
  await user.keyboard("b")
  expect(b?.checked).toBe(true)
  await user.keyboard("{Enter}")
  expect(document.activeElement).toBe(two)
  await user.keyboard("ab")
  expect(x?.checked && y?.checked).toBe(true)
  await user.keyboard("{Tab}ab")
  expect(document.activeElement).toBe(text)
  expect(text?.value).toBe("ab")
  expect(x?.checked && y?.checked).toBe(true)
  await user.keyboard("{Enter}")
  expect(answer).toHaveBeenCalledTimes(1)
  expect([...(answer.mock.calls[0]?.[0] ?? [])]).toEqual([
    ["size", "large"],
    ["extras", "box"],
    ["extras", "card"],
    ["extras", "ab"],
  ])
  form.reset()
  await Promise.resolve()
  flush()
  expect(one?.hidden).toBe(false)
  expect(one?.dataset.state).toBe("unanswered")
})
test("controlled navigation, numbers, IME and form scope", async () => {
  const [item, set] = createSignal("size")
  const change = vi.fn()
  const form = mount(() => (
    <>
      <QuestionsExample mode="numbers" controlled={item()} change={change} />
      <QuestionsExample />
    </>
  ))
  const a = required(form.querySelector("input"))
  a.focus()
  a.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))
  await user.keyboard("1")
  expect(a.checked).toBe(false)
  a.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))
  a.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "1",
      isComposing: true,
      bubbles: true,
    }),
  )
  expect(a.checked).toBe(false)
  await user.keyboard("1{Enter}")
  expect(change).toHaveBeenCalledWith("extras")
  expect(a.checked).toBe(true)
  expect(form.querySelector("fieldset")?.hidden).toBe(false)
  set("extras")
  flush()
  expect(document.activeElement).toBe(form.querySelectorAll("fieldset")[1])
  const other = required(host.querySelectorAll("form")[1])
  expect(new FormData(other).has("size")).toBe(false)
  const text = required(
    form.querySelector<HTMLInputElement>("input[type=text]"),
  )
  text.focus()
  await user.keyboard("12")
  expect(text.value).toBe("12")
  expect(new FormData(form).getAll("extras")).toEqual(["12"])
})
test("skip omits answers and reports status", async () => {
  const answer = vi.fn()
  const form = mount(() => <QuestionsExample onAnswer={answer} />)
  form.querySelector("input")?.focus()
  await user.keyboard("a{Enter}a")
  await user.click(
    required(form.querySelector<HTMLElement>("[data-slot=questionnaire-skip]")),
  )
  expect(form.querySelectorAll("fieldset")[1]?.dataset.state).toBe("skipped")
  expect(answer.mock.calls[0]?.[0].has("extras")).toBe(false)
})
test("user refs, handlers, defaults and cleanup", async () => {
  const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect"),
    abort = vi.spyOn(AbortController.prototype, "abort")
  const click = vi.fn(),
    change = vi.fn()
  let node!: HTMLInputElement
  const form = mount(() => (
    <Q.QuestionnaireRoot defaultItem="b">
      <Q.QuestionnaireItem name="a">
        <Q.QuestionnaireInput defaultValue="ok" />
      </Q.QuestionnaireItem>
      <Q.QuestionnaireItem name="b">
        <Q.QuestionnaireChoice defaultChecked value="one" onChange={change}>
          <Q.QuestionnaireChoiceInput ref={node} onClick={click} />
        </Q.QuestionnaireChoice>
      </Q.QuestionnaireItem>
    </Q.QuestionnaireRoot>
  ))
  expect(new FormData(form).get("a")).toBe("ok")
  expect(node.checked).toBe(true)
  await user.click(node)
  expect(click).toHaveBeenCalled()
  dispose()
  dispose = () => {}
  expect(disconnect).toHaveBeenCalled()
  expect(abort).toHaveBeenCalled()
})
test("axe", async () => {
  mount(() => (
    <>
      <MessagesExample />
      <QuestionsExample />
    </>
  ))
  const result = await axe.run(host)
  expect(
    result.violations.map((v) => [v.id, v.nodes.map((n) => n.failureSummary)]),
  ).toEqual([])
})
test("controlled choices, disabled shortcuts and native validity", async () => {
  const [checked, set] = createSignal(true)
  const change = vi.fn()
  const form = mount(() => (
    <Q.QuestionnaireRoot
      novalidate={false}
      shortcuts="letters"
      onSubmit={(e) => e.preventDefault()}
    >
      <Q.QuestionnaireItem name="first" multiple>
        <Q.QuestionnaireChoice disabled value="x">
          <Q.QuestionnaireChoiceInput />X
        </Q.QuestionnaireChoice>
        <Q.QuestionnaireChoice
          checked={checked()}
          value="a"
          onChange={(e) => {
            change()
            set(e.currentTarget.checked)
          }}
        >
          <Q.QuestionnaireChoiceInput />A
        </Q.QuestionnaireChoice>
      </Q.QuestionnaireItem>
      <Q.QuestionnaireItem name="second">
        <Q.QuestionnaireInput type="email" aria-label="Email" />
        <Q.QuestionnaireError />
      </Q.QuestionnaireItem>
      <Q.QuestionnaireNext />
      <Q.QuestionnaireSubmit />
    </Q.QuestionnaireRoot>
  ))
  expect(new FormData(form).get("first")).toBe("a")
  const input = required(form.querySelectorAll("input")[1])
  input.focus()
  await user.keyboard("a")
  expect(change).toHaveBeenCalledTimes(1)
  expect(new FormData(form).has("first")).toBe(false)
  set(true)
  flush()
  expect(input.checked).toBe(true)
  await user.keyboard("{Enter}{Tab}bad{Enter}")
  const email = required(form.querySelectorAll("input")[2])
  expect(document.activeElement).toBe(email)
  expect(email.getAttribute("aria-invalid")).toBe("true")
  expect(email.closest("fieldset")?.getAttribute("aria-describedby")).toBe(
    form.querySelector("[data-error]")?.id,
  )
})
