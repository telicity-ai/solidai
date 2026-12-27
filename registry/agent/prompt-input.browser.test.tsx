import "~/demo.css"
import { render } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { afterEach, assert, expect, test, vi } from "vitest"
import {
  PromptInput,
  PromptInputActions,
  PromptInputSubmit,
  PromptInputTextarea,
} from "./prompt-input"

let host: HTMLElement, dispose: () => void
function setup(view: Parameters<typeof render>[0]) {
  host = document.body.appendChild(document.createElement("main"))
  dispose = render(view, host)
  flush()
  const field = host.querySelector("textarea"),
    button = host.querySelector("button")
  assert(field && button)
  const enter = (options: KeyboardEventInit = {}) => {
    field.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
        ...options,
      }),
    )
    flush()
  }
  const input = (text: string) => {
    field.value = text
    field.dispatchEvent(new InputEvent("input", { bubbles: true }))
    flush()
  }
  return { field, button, enter, input }
}
afterEach(() => {
  dispose()
  host.remove()
})
test.each([true, false])(
  "Korean composition, modifiers and focus (controlled %s)",
  (controlled) => {
    const [value, set] = createSignal("한글")
    const submit = vi.fn()
    const { field, enter } = setup(() => (
      <PromptInput
        defaultValue="한글"
        value={controlled ? value() : undefined}
        onValueChange={(v) => set(v)}
        onSubmit={submit}
      />
    ))
    enter({ isComposing: true })
    field.dispatchEvent(
      new CompositionEvent("compositionend", { bubbles: true }),
    )
    enter({ keyCode: 229 })
    enter({ shiftKey: true })
    enter({ key: "Escape" })
    expect(submit).not.toHaveBeenCalled()
    enter()
    expect(submit).toHaveBeenCalledWith("한글")
    expect(field.value).toBe("")
    expect(document.activeElement).toBe(field)
  },
)
test("controlled owner can decline changes", async () => {
  const { field, enter, input } = setup(() => (
    <PromptInput value="Keep" onSubmit={() => {}} />
  ))
  enter()
  expect(field.value).toBe("Keep")
  input("Ignored")
  await Promise.resolve()
  expect(field.value).toBe("Keep")
})
test("user handlers can cancel each stage", () => {
  const submit = vi.fn()
  let cancel = "key"
  const key = vi.fn((e: Event) => {
    if (cancel === "key") e.preventDefault()
  })
  const click = vi.fn((e: Event) => {
    if (cancel === "click") e.preventDefault()
  })
  const form = vi.fn((e: Event) => {
    if (cancel === "form") e.preventDefault()
  })
  const { button, enter } = setup(() => (
    <PromptInput defaultValue="Example" onFormSubmit={form} onSubmit={submit}>
      <PromptInputTextarea onKeyDown={key} />
      <PromptInputActions>
        <PromptInputSubmit onClick={click} />
      </PromptInputActions>
    </PromptInput>
  ))
  enter()
  cancel = "click"
  button.click()
  expect(form).not.toHaveBeenCalled()
  cancel = "form"
  enter()
  expect(submit).not.toHaveBeenCalled()
  cancel = ""
  button.click()
  flush()
  expect(submit).toHaveBeenCalledOnce()
  expect(key).toHaveBeenCalledTimes(2)
  expect(click).toHaveBeenCalledTimes(2)
})
test("disabled explains why, Stop only with a handler, a double press never stops, Enter only sends", () => {
  let now = 1
  vi.spyOn(performance, "now").mockImplementation(() => now)
  const [blocked, set] = createSignal(true)
  const [canStop, enable] = createSignal(false)
  const stop = vi.fn(),
    submit = vi.fn()
  const { field, button, input, enter } = setup(() => (
    <PromptInput
      disabled={blocked()}
      disabledReason="Answer first"
      status="streaming"
      onSubmit={submit}
      onStop={canStop() ? stop : undefined}
    />
  ))
  expect(button.ariaLabel).toBe("Send")
  expect(
    document.getElementById(field.getAttribute("aria-describedby") ?? "")
      ?.textContent,
  ).toBe("Answer first")
  input("write")
  enter()
  expect(field.value).toBe("write")
  set(false)
  input("  ")
  expect(button.disabled).toBe(true)
  enable(true)
  flush()
  expect(button.ariaLabel).toBe("Stop")
  now += 299
  button.click()
  enter()
  expect(stop).not.toHaveBeenCalled()
  now++
  enter()
  expect(stop).not.toHaveBeenCalled()
  button.click()
  expect(stop).toHaveBeenCalledOnce()
  input("next")
  enter()
  expect(submit).toHaveBeenCalledWith("next")
})
test.each(["", "new draft"])(
  "a rejection keeps the failed text and %j",
  async (next) => {
    const pending = Promise.withResolvers<void>()
    const { field, enter, input } = setup(() => (
      <PromptInput defaultValue="original" onSubmit={() => pending.promise} />
    ))
    enter()
    expect(field.value).toBe("")
    if (next) input(next)
    pending.reject(new Error("Offline"))
    await Promise.resolve()
    flush()
    expect(field.value).toBe(next || "original")
    const failed = () => host.querySelector("form")?.textContent ?? ""
    expect(host.querySelector("[role=status]")?.textContent).toBe(
      "Could not send.",
    )
    if (next) {
      expect(failed()).toContain("original")
      const restore = [...host.querySelectorAll("button")].find(
        (b) => b.textContent === "Restore",
      )
      restore?.click()
      flush()
      expect(field.value).toBe("original\n\nnew draft")
      expect(failed()).not.toContain("original")
      expect(host.querySelector("[role=status]")?.textContent).toBe("")
    }
  },
)
