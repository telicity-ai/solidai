import { render } from "@solidjs/web"
import { createSignal, type Element, flush } from "solid-js"
import { afterEach, assert, expect, test, vi } from "vitest"
import { WebPreview } from "./web-preview"

const host = document.createElement("main")
let dispose: () => void
function mount(view: () => Element) {
  document.body.append(host)
  dispose = render(view, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
})
const local = new URL("/apps/www/public/checkout-example.html", location.origin)
  .href
const frame = () => host.querySelector("iframe")
test("invalid schemes, missing host, credentials and deceptive addresses", () => {
  const [url, set] = createSignal("")
  mount(() => <WebPreview url={url()} />)
  for (const value of [
    "javascript:void(0)",
    "data:text/html,x",
    `blob:${local}`,
    "file:///tmp",
    "/relative",
    "//host",
    "https:///x",
    "http://",
    "http://user@host",
    "https://u:p@host",
    "https://@host",
    " https://host",
    `${local} `,
    `${local}\n`,
    `${local}\u0001`,
    `${local}\u202e`,
    "https://h\\x",
  ]) {
    set(value)
    flush()
    expect(frame(), value).toBeNull()
    expect(host.querySelector("a")).toBeNull()
    expect(host.querySelector("[role=alert]")).not.toBeNull()
  }
  set("https://bücher.example/")
  flush()
  expect(host.textContent).toContain("xn--bcher-kva.example")
  expect(host.querySelector("a")?.rel).toBe("noopener noreferrer")
})
test("same-origin escape is refused before insertion, including policy changes", () => {
  const [policy, set] = createSignal(
    "Allow-Scripts\tALLOW-SAME-ORIGIN allow-scripts",
  )
  const observer = new MutationObserver(() => {})
  observer.observe(host, { childList: true, subtree: true })
  mount(() => <WebPreview url={local} sandbox={policy()} />)
  expect(frame()).toBeNull()
  expect(host.textContent).toContain("different origin")
  expect(
    observer
      .takeRecords()
      .flatMap((r) => Array.from(r.addedNodes))
      .some((n) => n instanceof HTMLIFrameElement),
  ).toBe(false)
  set("")
  flush()
  expect(frame()?.getAttribute("sandbox")).toBe("")
  set("allow-scripts")
  flush()
  const safe = frame()
  assert(safe)
  set("allow-same-origin  ALLOW-SCRIPTS")
  flush()
  expect(frame()).toBeNull()
  expect(safe.getAttribute("sandbox")).toBe("allow-scripts")
  observer.disconnect()
})
test("the browser denies parent, cookie and storage access, reload replaces only the frame", async () => {
  const reload = vi.fn()
  mount(() => <WebPreview url={local} onReload={reload} />)
  const first = frame()
  assert(first)
  expect(first.referrerPolicy).toBe("no-referrer")
  expect(first.sandbox.value).toBe("allow-scripts allow-forms")
  const message = Promise.withResolvers<unknown>()
  const receive = (e: MessageEvent) => {
    if (e.source !== first.contentWindow) return
    message.resolve(e.data)
  }
  window.addEventListener("message", receive)
  try {
    first.srcdoc = `<script>parent.postMessage([()=>parent.document,()=>document.cookie,()=>localStorage,()=>sessionStorage].map(read=>{try{read();return "allowed"}catch(error){return error.name}}),"*")</script>`
    expect(await message.promise).toEqual(Array(4).fill("SecurityError"))
  } finally {
    window.removeEventListener("message", receive)
  }
  const button = host.querySelector("button")
  assert(button)
  button.focus()
  button.click()
  flush()
  expect(frame()).not.toBe(first)
  expect(document.activeElement).toBe(button)
  expect(reload).toHaveBeenCalledOnce()
})
test("the parent owns navigation and edits survive failure, IME and unrelated updates", async () => {
  const [url, set] = createSignal(local),
    [title, rename] = createSignal("A")
  const wait = Promise.withResolvers<void>()
  const navigate = vi.fn().mockReturnValueOnce(wait.promise)
  mount(() => <WebPreview title={title()} url={url()} onNavigate={navigate} />)
  const input = host.querySelector("input")
  assert(input)
  const enter = (isComposing = false) =>
    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Enter",
        isComposing,
      }),
    )
  input.value = `${local}?draft`
  input.dispatchEvent(new Event("input", { bubbles: true }))
  flush()
  rename("B")
  flush()
  enter(true)
  expect(navigate).not.toHaveBeenCalled()
  enter()
  enter()
  flush()
  expect(navigate.mock.calls).toEqual([[`${local}?draft`]])
  wait.reject()
  await Promise.resolve()
  flush()
  expect(host.textContent).toContain("Try again")
  expect(input.value).toBe(`${local}?draft`)
  enter()
  await Promise.resolve()
  flush()
  expect(navigate).toHaveBeenCalledTimes(2)
  expect(frame()?.src).toBe(local)
  set(`${local}?new`)
  flush()
  expect(host.querySelector("input")?.value).toBe(`${local}?new`)
})
test("an owner update with the same URL keeps the running page", () => {
  const [run, set] = createSignal({ url: local, title: "One" })
  mount(() => <WebPreview class="h-96" url={run().url} title={run().title} />)
  const first = frame()
  set({ url: local, title: "Two" })
  flush()
  expect(frame()).toBe(first)
  expect(first?.title).toBe("Two")
})
