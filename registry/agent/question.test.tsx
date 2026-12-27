import { render } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { Question } from "./question"

const host = document.createElement("div")
let dispose: () => void
afterEach(() => {
  dispose()
  host.remove()
})
const sample = {
  id: "size",
  title: "Size?",
  options: [
    { value: "s", label: "Small" },
    { value: "l", label: "Large" },
  ],
}
for (const target of ["label", "input", "Enter", "cancel"]) {
  test(`single choice ${target}`, async () => {
    document.body.append(host)
    const submit = vi.fn()
    dispose = render(
      () => (
        <Question
          state="waiting"
          questions={[sample]}
          onSubmit={submit}
          onKeyDown={(e) => {
            if (target === "cancel") e.preventDefault()
          }}
        />
      ),
      host,
    )
    flush()
    const input = host.querySelector("input")
    if (!input) throw Error("Missing input")
    if (target === "label" || target === "input")
      host.querySelector<HTMLElement>(target)?.click()
    else
      input.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Enter",
          bubbles: true,
          cancelable: true,
        }),
      )
    await Promise.resolve()
    flush()
    expect(submit.mock.calls).toEqual(
      target === "cancel" ? [] : [[{ size: ["s"] }]],
    )
    expect(host.textContent).toContain("Small")
  })
}
test("keeps choices and free text across navigation and replacement", () => {
  const [rev, set] = createSignal(0)
  const submit = vi.fn(),
    skip = vi.fn()
  document.body.append(host)
  dispose = render(
    () => (
      <Question
        state="waiting"
        questions={[
          {
            ...sample,
            title: String(rev()),
            multiple: true,
            allowOther: true,
            options: sample.options.map((o) => ({ ...o })),
          },
          { ...sample, id: "second" },
        ]}
        onSubmit={submit}
        onSkip={skip}
      />
    ),
    host,
  )
  flush()
  const inputs = host.querySelectorAll("input")
  inputs[0]?.click()
  inputs[1]?.click()
  if (!inputs[2]) throw Error("Missing text input")
  inputs[2].value = "other"
  inputs[2]?.dispatchEvent(new Event("input", { bubbles: true }))
  set(1)
  flush()
  expect(host.querySelector("input")).toBe(inputs[0])
  const nav = (slot: string) => {
    host
      .querySelector<HTMLButtonElement>(`[data-slot=questionnaire-${slot}]`)
      ?.click()
    flush()
  }
  nav("next")
  nav("previous")
  expect(inputs[0]?.checked).toBe(true)
  expect(inputs[2]?.value).toBe("other")
  nav("next")
  nav("skip")
  expect(skip).toHaveBeenCalledOnce()
  expect(submit.mock.calls).toEqual([
    [{ size: ["s", "l", "other"], second: [] }],
  ])
  expect(host.textContent).toContain("other")
})
test("restores an answer without active controls", () => {
  dispose = render(
    () => (
      <Question
        state="done"
        questions={[sample]}
        answers={{ size: ["l"] }}
        onSubmit={vi.fn()}
      />
    ),
    host,
  )
  flush()
  expect(host.textContent).toContain("Large")
  expect(host.querySelector("input")).toBeNull()
})
