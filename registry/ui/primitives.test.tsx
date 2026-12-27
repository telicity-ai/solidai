import { render } from "@solidjs/web"
import { createSignal, type Element, flush } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { createNow } from "../lib/now"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { Collapsible, CollapsibleTrigger } from "./collapsible"
import { Textarea } from "./textarea"

const host = document.createElement("div")
let dispose: () => void
function mount(view: () => Element) {
  document.body.append(host)
  dispose = render(view, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
  vi.useRealTimers()
})
test("controlled values and forwarded attributes", () => {
  const [value, setValue] = createSignal(false)
  mount(() => (
    <>
      <Checkbox checked={value()} onChange={setValue}>
        Check
      </Checkbox>
      <Collapsible open={value()} onOpenChange={setValue}>
        <CollapsibleTrigger>Toggle</CollapsibleTrigger>
      </Collapsible>
      <Button class="rounded-none" id="action">
        Action
      </Button>
    </>
  ))
  host.querySelector("input")?.click()
  flush()
  expect(host.querySelector("button")?.getAttribute("aria-expanded")).toBe(
    "true",
  )
  host.querySelector("button")?.click()
  flush()
  expect(host.querySelector("input")?.checked).toBe(false)
  expect(host.querySelector("#action")?.className).not.toContain(
    "rounded-[16px]",
  )
})
test("uncontrolled field forwards input", () => {
  const change = vi.fn()
  mount(() => (
    <Textarea defaultValue="hello" aria-label="Text" onChange={change} />
  ))
  const input = host.querySelector("textarea")
  if (!input) throw Error()
  expect(input.value).toBe("hello")
  input.value = "edited"
  input.dispatchEvent(new Event("input", { bubbles: true }))
  flush()
  expect(change).toHaveBeenCalledWith("edited")
  expect(input.value).toBe("edited")
})
test("clock stops when inactive", () => {
  vi.useFakeTimers()
  const [active, setActive] = createSignal(true)
  mount(() => {
    const now = createNow(active)
    return <time>{now()}</time>
  })
  const initial = host.textContent
  vi.advanceTimersByTime(1000)
  flush()
  expect(host.textContent).not.toBe(initial)
  setActive(false)
  flush()
  expect(vi.getTimerCount()).toBe(0)
})
test("controlled field and validation attributes follow props", () => {
  const [text, setText] = createSignal("")
  mount(() => (
    <Textarea
      value={text()}
      onChange={setText}
      id="notes"
      name="notes"
      required
      validationState="invalid"
    />
  ))
  const input = host.querySelector("textarea")
  expect(input?.id).toBe("notes")
  expect(input?.required).toBe(true)
  expect(input?.getAttribute("aria-invalid")).toBe("true")
  setText("long".repeat(100))
  flush()
  expect(input?.value).toBe(text())
})
