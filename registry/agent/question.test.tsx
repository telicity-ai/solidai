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
  // A partly answered form is a submission, not a skip.
  expect(skip).not.toHaveBeenCalled()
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

test("skipping everything reports once, through onSkip", () => {
  const submit = vi.fn(),
    skip = vi.fn()
  document.body.append(host)
  dispose = render(
    () => (
      <Question
        state="waiting"
        questions={[sample]}
        onSubmit={submit}
        onSkip={skip}
      />
    ),
    host,
  )
  flush()
  host
    .querySelector<HTMLButtonElement>("[data-slot=questionnaire-skip]")
    ?.click()
  flush()
  expect(skip).toHaveBeenCalledOnce()
  expect(submit).not.toHaveBeenCalled()
  expect(host.querySelector("[role=status]")?.textContent).toBe("Skipped")
})
test("a failed send reopens with the choice kept, a new question starts over", async () => {
  const [id, set] = createSignal("one")
  const submit = vi.fn().mockRejectedValueOnce(Error("Offline"))
  document.body.append(host)
  dispose = render(
    () => (
      <Question
        state="waiting"
        questions={[{ ...sample, id: id() }]}
        onSubmit={submit}
      />
    ),
    host,
  )
  flush()
  const pick = async () => {
    host.querySelectorAll("input")[1]?.click()
    await Promise.resolve()
    flush()
    await Promise.resolve()
    flush()
  }
  await pick()
  expect(host.querySelector("[role=alert]")?.textContent).toBe(
    "Could not send. Try again",
  )
  expect(host.querySelectorAll("input")[1]?.checked).toBe(true)
  await pick()
  expect(host.querySelector("input")).toBeNull()
  expect(host.querySelector("[data-chosen]")?.textContent).toContain("Large")
  expect(host.textContent).toContain("Small")
  set("two")
  flush()
  expect(host.querySelector("[role=alert]")).toBeNull()
  expect(host.querySelector(":checked")).toBeNull()
  await pick()
  expect(submit.mock.calls).toEqual([
    [{ one: ["l"] }],
    [{ one: ["l"] }],
    [{ two: ["l"] }],
  ])
})
