import "../../demo.css"
import { render } from "@solidjs/web"
import type { StepState } from "@solidual/core"
import axe from "axe-core"
import { createSignal, flush, type Element as View } from "solid-js"
import { afterEach, expect, test } from "vitest"
import { userEvent } from "vitest/browser"
import {
  Approval,
  ApprovalActions,
  ApprovalNote,
  ApprovalPreview,
  ApprovalResult,
  ApprovalTitle,
} from "./approval"
import Approve from "./approval.demo"
import Meter from "./context-meter.demo"
import { Question } from "./question"
import Ask from "./question.demo"

const host = document.createElement("main")
let dispose: () => void
function mount(fn: () => View) {
  document.body.append(host)
  host.className = "w-[280px] bg-card text-card-foreground"
  dispose = render(fn, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
  document.documentElement.classList.remove("dark", "neutral", "light")
})

for (const mode of ["light", "dark", "neutral", "dark neutral"]) {
  test(`axe at 280px ${mode}`, async () => {
    document.documentElement.classList.add(...mode.split(" "))
    mount(() => (
      <>
        <Approve />
        <Ask />
        <Meter />
      </>
    ))
    expect(host.scrollWidth).toBe(280)
    const result = await axe.run(host)
    expect(
      result.violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.failureSummary),
      ]),
    ).toEqual([])
  })
}
const button = (action: string) => {
  const result = host.querySelector<HTMLButtonElement>(
    `[data-response="${action}"]`,
  )
  if (!result) throw Error("Missing button")
  return result
}
for (const custom of [true, false]) {
  test(`all approval states keep both dimensions, custom ${custom}`, async () => {
    const [state, set] = createSignal<StepState>("waiting")
    const [deny, denied] = createSignal(false)
    const command = `  echo\n${"x".repeat(300)}\u202e\u200b\u0001  `
    let calls = 0
    mount(() => (
      <Approval
        state={state()}
        request={{
          id: "r",
          answer: deny()
            ? "denied"
            : state() === "waiting"
              ? undefined
              : "approved",
        }}
        onRespond={() => {
          if (++calls === 1) throw Error()
        }}
        onAskAgain={() => {
          denied(false)
          set("waiting")
        }}
      >
        <ApprovalTitle>{"why".repeat(80)}</ApprovalTitle>
        <ApprovalPreview>{command}</ApprovalPreview>
        <ApprovalNote>Example</ApprovalNote>
        {custom && (
          <>
            <ApprovalResult title="Example result" note="A note" />
            <ApprovalActions />
          </>
        )}
      </Approval>
    ))
    const card = host.firstElementChild as HTMLElement
    expect(card.querySelector("bdi")?.textContent).toBe(command)
    expect(card.textContent).toContain("\\u202e\\u200b\\u0001")
    const dimensions = () => [
      card.offsetHeight,
      card.offsetWidth,
      host.scrollWidth,
    ]
    const initial = dimensions()
    expect(initial[2]).toBe(280)
    expect(
      Array.from(card.querySelectorAll("button")).filter(
        (b) => b.checkVisibility() && !b.closest("[inert]"),
      ),
    ).toHaveLength(2)
    button("approve").focus()
    await userEvent.keyboard("{Enter}")
    expect(document.activeElement).toBe(card)
    expect(card.querySelector("[role=alert]")?.hasAttribute("inert")).toBe(
      false,
    )
    expect(dimensions()).toEqual(initial)
    button("approve").click()
    button("deny").click()
    flush()
    expect(calls).toBe(2)
    expect(button("approve").disabled).toBe(true)
    for (const next of [
      "queued",
      "running",
      "done",
      "failed",
      "stopped",
    ] as const) {
      set(next)
      flush()
      expect(dimensions()).toEqual(initial)
    }
    denied(true)
    flush()
    expect(dimensions()).toEqual(initial)
    button("again").click()
    flush()
    expect(button("deny").disabled).toBe(false)
    expect(dimensions()).toEqual(initial)
  })
}
test("arrows, letter shortcuts and Enter stay in the focused form", async () => {
  const results: unknown[] = []
  const form = () => (
    <Question
      state="waiting"
      questions={[
        {
          id: "q",
          title: "Choose",
          options: [
            { label: "First", value: "a" },
            { label: "Second", value: "b" },
          ],
        },
      ]}
      onSubmit={(v) => {
        results.push(v)
      }}
    />
  )
  mount(() => (
    <>
      {form()}
      {form()}
    </>
  ))
  const inputs = host.querySelectorAll("input")
  inputs[0]?.focus()
  await userEvent.keyboard("{ArrowDown}")
  expect(inputs[1]?.checked).toBe(true)
  inputs[2]?.focus()
  await userEvent.keyboard("{ArrowRight}")
  expect(inputs[1]?.checked).toBe(true)
  expect(results).toEqual([])
  await userEvent.keyboard("a")
  inputs[1]?.focus()
  await userEvent.keyboard("{Enter}")
  expect(results).toEqual([{ q: ["a"] }, { q: ["b"] }])
  expect(document.activeElement).toBe(host.querySelector("form"))
})
test("enter while typing, automatic decisions, stopped and hidden content", async () => {
  const [state, set] = createSignal<StepState>("done")
  let calls = 0
  mount(() => (
    <>
      <input aria-label="Prompt" />
      <Approval
        state={state()}
        request={{
          id: "a",
          answer: state() === "done" ? "approved" : undefined,
          automatic: state() === "done",
        }}
        onRespond={() => {
          calls++
        }}
      >
        <ApprovalTitle>Example approval?</ApprovalTitle>
        <ApprovalPreview>echo hello</ApprovalPreview>
      </Approval>
    </>
  ))
  function copy() {
    const selection = window.getSelection()
    selection?.selectAllChildren(host)
    const text = selection?.toString()
    selection?.removeAllRanges()
    return text
  }
  expect(copy()).toContain("Approved automatically")
  expect(copy()).not.toContain("You approved")
  expect(copy()).not.toContain("Example approval?")
  set("stopped")
  flush()
  expect(copy()).not.toContain("Nothing was changed")
  const input = host.querySelector("input")
  input?.focus()
  set("waiting")
  flush()
  await userEvent.keyboard("hello{Enter}")
  expect(document.activeElement).toBe(input)
  expect(calls).toBe(0)
  expect(copy()).not.toContain("Could not send")
  expect(copy()).not.toContain("Approved automatically")
  button("approve").focus()
  await userEvent.keyboard("{Enter}")
  button("deny").click()
  expect(calls).toBe(1)
  expect(document.activeElement).toBe(host.lastElementChild)
})
