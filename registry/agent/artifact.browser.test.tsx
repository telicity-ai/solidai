import "../../demo.css"
import { render } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { afterEach, assert, expect, test, vi } from "vitest"
import { Artifact } from "./artifact"

const host = document.createElement("main")
let dispose: () => void
afterEach(() => {
  dispose()
  host.remove()
})
const versions = (...ids: string[]) =>
  ids.map((id) => ({ id, label: `Version ${id}` }))
function select(id: string) {
  const picker = host.querySelector("select")
  assert(picker)
  picker.value = id
  picker.dispatchEvent(new Event("change", { bubbles: true }))
  flush()
}
test("stream into a stable document and remount only on version changes", () => {
  document.body.append(host)
  const [list, set] = createSignal(versions("1", "2"))
  const [text, write] = createSignal("start")
  dispose = render(
    () => (
      <Artifact
        title="Report"
        class="h-64"
        versions={list().map((v) => ({ ...v }))}
      >
        {(id) => (
          <>
            <input aria-label="Note" />
            <p style="height:900px">
              {id}
              {text()}
            </p>
          </>
        )}
      </Artifact>
    ),
    host,
  )
  flush()
  const body = host.querySelector<HTMLElement>("[data-slot=artifact-body]")
  assert(body)
  const input = host.querySelector("input")
  assert(input)
  expect(body.textContent).toBe("2start")
  expect(host.querySelector("select")?.value).toBe("2")
  input.focus()
  input.value = "edited"
  body.scrollTop = 123
  write("stream")
  set(versions("1", "2", "3"))
  flush()
  expect(body.textContent).toBe("2stream")
  expect(body.scrollTop).toBe(123)
  expect(document.activeElement).toBe(input)
  select("1")
  expect(host.querySelector("input")?.value).toBe("")
  set(versions("1", "2", "3", "4"))
  flush()
  expect(host.querySelector("p")?.textContent).toBe("1stream")
  host.querySelector("button")?.click()
  flush()
  expect(host.querySelector("select")?.value).toBe("4")
  set(versions("1", "2"))
  flush()
  expect(host.textContent).toContain("Version removed")
  expect(host.querySelector("p")?.textContent).toBe("2stream")
  set([])
  flush()
  expect(host.querySelector("select")).toBeNull()
  expect(host.querySelector("p")?.textContent).toBe("stream")
})
test("controlled selection can be refused, close is explicit", () => {
  document.body.append(host)
  const change = vi.fn(),
    close = vi.fn()
  const [version, set] = createSignal("1")
  dispose = render(
    () => (
      <Artifact
        title="Report"
        version={version()}
        versions={versions("1", "2")}
        onVersionChange={change}
        onClose={close}
      >
        <p>Document</p>
      </Artifact>
    ),
    host,
  )
  flush()
  select("2")
  expect(change).toHaveBeenCalledWith("2")
  expect(host.querySelector("select")?.value).toBe("1")
  set("2")
  flush()
  expect(host.querySelector("select")?.value).toBe("2")
  expect(host.textContent).toContain("Document")
  host.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  )
  expect(close).not.toHaveBeenCalled()
  host.querySelector("button")?.click()
  expect(close).toHaveBeenCalledOnce()
})
test("element children also get a fresh editor across versions", () => {
  document.body.append(host)
  dispose = render(
    () => (
      <Artifact title="Report" versions={versions("1", "2")}>
        <input aria-label="Comment" />
      </Artifact>
    ),
    host,
  )
  flush()
  const first = host.querySelector("input")
  assert(first)
  first.value = "draft"
  select("1")
  expect(host.querySelector("input")?.value).toBe("")
})
test("a version without a list is not called removed", () => {
  document.body.append(host)
  dispose = render(
    () => (
      <Artifact title="Report" version="3">
        {(id) => <p>{id}</p>}
      </Artifact>
    ),
    host,
  )
  flush()
  expect(host.querySelector("p")?.textContent).toBe("3")
  expect(host.textContent).not.toContain("removed")
})
