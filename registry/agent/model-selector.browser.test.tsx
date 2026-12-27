import "../../demo.css"
import { render } from "@solidjs/web"
import axe from "axe-core"
import { createSignal, flush, type Element as View } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"
import { Attachment } from "./attachment"
import AttachmentDemo from "./attachment.demo"
import { ModelSelector } from "./model-selector"
import ModelDemo from "./model-selector.demo"
import { PromptInputAttach } from "./prompt-input-attach"
import AttachDemo from "./prompt-input-attach.demo"
import { Sources } from "./sources"
import SourcesDemo from "./sources.demo"
import { Suggestion } from "./suggestion"
import SuggestionDemo from "./suggestion.demo"

const host = document.createElement("main")
let dispose: () => void
function mount(view: () => View) {
  document.body.append(host)
  host.className = "w-[280px] bg-card text-card-foreground"
  dispose = render(view, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
  document.documentElement.classList.remove("neutral", "dark", "light")
})
function get(selector: string) {
  const el = document.querySelector<HTMLElement>(selector)
  if (!el) throw Error(selector)
  return el
}
const long = "a".repeat(200)
for (const mode of ["light", "dark", "neutral", "dark neutral"])
  test(`axe at 280px ${mode}`, async () => {
    document.documentElement.classList.add(...mode.split(" "))
    mount(() => (
      <>
        <ModelDemo />
        <AttachmentDemo />
        <AttachDemo />
        <SourcesDemo />
        <SuggestionDemo />
        <Sources
          sources={[{ id: "x", title: long, url: "javascript:alert(1)" }]}
          defaultOpen
        />
        <Attachment
          attachment={{ id: "x", name: `${long}.png`, state: "uploading" }}
        />
        <Suggestion suggestions={[long]} onSelect={() => {}} />
        <ModelSelector
          models={[{ id: "x", name: long }]}
          value="x"
          onValueChange={() => {}}
        />
      </>
    ))
    expect(host.scrollWidth).toBe(280)
    expect(host.querySelector("a[href^=javascript]")).toBeNull()
    expect(
      (await axe.run(host)).violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.failureSummary),
      ]),
    ).toEqual([])
  })
const models = Array.from({ length: 200 }, (_, i) => ({
  id: String(i),
  name: `Example ${i}`,
  disabled: i === 0,
}))
test("eight options use a menu, disabled choices are skipped", async () => {
  const change = vi.fn()
  mount(() => (
    <ModelSelector
      models={models.slice(0, 8)}
      value="2"
      onValueChange={change}
    />
  ))
  get("main button").focus()
  await userEvent.keyboard("{Enter}")
  expect(document.querySelectorAll("[role=menuitem]")).toHaveLength(8)
  await userEvent.keyboard("{Enter}")
  expect(change).toHaveBeenCalledWith("1")
})
test("search 200 options, keep a failed query, and return focus after retry", async () => {
  const change = vi.fn().mockRejectedValueOnce(Error())
  mount(() => (
    <ModelSelector models={models} value="2" onValueChange={change} />
  ))
  const button = get("main button")
  button.focus()
  await userEvent.keyboard("{Enter}")
  const input = get("[data-slot=command-input]")
  expect(document.querySelectorAll("[role=option]")).toHaveLength(200)
  await vi.waitFor(() => expect(document.activeElement).toBe(input))
  await userEvent.keyboard("{Enter}")
  expect(change).not.toHaveBeenCalled()
  await userEvent.keyboard("199")
  input.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Enter",
      isComposing: true,
      bubbles: true,
    }),
  )
  flush()
  expect(change).not.toHaveBeenCalled()
  await userEvent.keyboard("{Enter}")
  expect(change).toHaveBeenCalledWith("199")
  expect(get("[role=dialog]").textContent).toContain("Try again")
  await userEvent.keyboard("{ArrowDown}{Enter}")
  expect(change).toHaveBeenCalledTimes(2)
  await vi.waitFor(() => expect(document.activeElement).toBe(button))
})
test("files reset, text stays native and directories are skipped", async () => {
  const receive = vi.fn()
  mount(() => (
    <form>
      <textarea aria-label="Prompt" />
      <PromptInputAttach onFiles={receive} />
    </form>
  ))
  const input = host.querySelector("input")
  if (!input) throw Error()
  const data = new DataTransfer()
  const file = new File(["example"], "example.txt")
  data.items.add(file)
  for (let i = 0; i < 2; i++) {
    const picked = new DataTransfer()
    picked.items.add(file)
    input.files = picked.files
    input.dispatchEvent(new Event("change", { bubbles: true }))
    expect(input.value).toBe("")
    await Promise.resolve()
  }
  const area = get("textarea")
  const paste = (d: DataTransfer) =>
    area.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: d,
        bubbles: true,
        cancelable: true,
      }),
    )
  const text = new DataTransfer()
  text.setData("text/plain", "hello")
  expect(paste(text)).toBe(true)
  expect(paste(data)).toBe(false)
  await Promise.resolve()
  const drop = () =>
    area.dispatchEvent(
      new DragEvent("drop", {
        dataTransfer: data,
        bubbles: true,
        cancelable: true,
      }),
    )
  expect(drop()).toBe(false)
  await Promise.resolve()
  vi.spyOn(DataTransferItem.prototype, "webkitGetAsEntry").mockReturnValue({
    isDirectory: true,
  } as FileSystemEntry)
  expect(drop()).toBe(false)
  expect(receive).toHaveBeenCalledTimes(4)
  expect(receive).toHaveBeenLastCalledWith([file])
})
test("local image reserves space and releases each URL", () => {
  const revoke = vi.spyOn(URL, "revokeObjectURL")
  const [file, set] = createSignal(new File([], "a.png", { type: "image/png" }))
  mount(() => (
    <Attachment
      attachment={{ id: "a", name: file().name, state: "ready" }}
      file={file()}
    />
  ))
  const image = get("main img")
  expect(image.offsetWidth).toBe(40)
  expect(image.offsetHeight).toBe(40)
  set(new File([], "b.png", { type: "image/png" }))
  flush()
  expect(revoke).toHaveBeenCalledTimes(1)
  dispose()
  dispose = () => {}
  expect(revoke).toHaveBeenCalledTimes(2)
})
test("a pending retry locks once and cannot update the next file", async () => {
  let reject!: () => void
  const retry = vi.fn(
    () =>
      new Promise<void>((_, fail) => {
        reject = () => fail(Error())
      }),
  )
  const [id, set] = createSignal("one")
  mount(() => (
    <Attachment
      attachment={{ id: id(), name: id(), state: "failed" }}
      onRetry={retry}
    />
  ))
  const button = get("main button")
  button.focus()
  button.click()
  button.click()
  expect(retry).toHaveBeenCalledTimes(1)
  expect(document.activeElement).toBe(get("[data-slot=attachment]"))
  set("two")
  flush()
  reject()
  await Promise.resolve()
  flush()
  expect(host.textContent).not.toContain("Try again")
  button.click()
  expect(retry).toHaveBeenCalledTimes(2)
})

test("sources filter unsafe links and preserve expansion across replacements", async () => {
  const [url, set] = createSignal("https://docs.solidjs.com")
  mount(() => <Sources sources={[{ id: "doc", title: "Guide", url: url() }]} />)
  get("main button").click()
  flush()
  expect(get("main a").getAttribute("target")).toBe("_blank")
  expect(get("main a").textContent).toContain("opens in a new tab")
  set("javascript:alert(1)")
  flush()
  expect(host.querySelector("a")).toBeNull()
  expect(host.textContent).toContain("Guide")
})
test("a scrollable suggestion retries after failure without duplicate submissions", async () => {
  const select = vi.fn().mockRejectedValueOnce(Error())
  mount(() => (
    <Suggestion suggestions={[long, "Review"]} scroll onSelect={select} />
  ))
  const strip = get("fieldset")
  expect(strip.tabIndex).toBe(0)
  expect(strip.scrollWidth).toBeGreaterThan(strip.clientWidth)
  const button = get("main button")
  button.click()
  button.click()
  expect(select).toHaveBeenCalledTimes(1)
  await vi.waitFor(() => expect(host.textContent).toContain("Try again"))
  button.click()
  expect(select).toHaveBeenCalledTimes(2)
})
test("empty lists and zero progress are explicit", () => {
  mount(() => (
    <>
      <Sources sources={[]} />
      <ModelSelector models={[]} value="" onValueChange={() => {}} />
      <Suggestion suggestions={[]} onSelect={() => {}} />
      <Attachment
        attachment={{
          id: "file",
          name: "test",
          state: "uploading",
          progress: 0,
          size: 0,
        }}
      />
    </>
  ))
  expect(host.textContent).toContain("0 sources")
  expect(host.textContent).toContain("No models")
  expect(host.textContent).toContain("Uploading0%")
  expect(get("[role=progressbar]").getAttribute("aria-valuenow")).toBe("0")
  expect(host.textContent).toContain("0 B")
  expect(host.querySelectorAll("button:enabled")).toHaveLength(0)
})
test("batches overlap, failures collect and one retry sends them all", async () => {
  const settle: ((ok: boolean) => void)[] = []
  const receive = vi.fn(
    (_: File[]) =>
      new Promise<void>((done, fail) => {
        settle.push((ok) => (ok ? done() : fail(Error())))
      }),
  )
  mount(() => (
    <form>
      <PromptInputAttach onFiles={receive} />
    </form>
  ))
  const [a, b, c] = ["a", "b", "c"].map((name) => new File([name], name))
  const send = (type: "drop" | "paste", file?: File, html = false) => {
    const data = new DataTransfer()
    if (file) data.items.add(file)
    if (html) {
      data.setData("text/plain", "cell")
      data.setData("text/html", "<b>cell</b>")
    }
    const init = { bubbles: true, cancelable: true }
    return get("form").dispatchEvent(
      type === "drop"
        ? new DragEvent(type, { ...init, dataTransfer: data })
        : new ClipboardEvent(type, { ...init, clipboardData: data }),
    )
  }
  for (const file of [a, b, c]) send("drop", file)
  expect(receive).toHaveBeenCalledTimes(3)
  settle[0]?.(false)
  settle[1]?.(true)
  settle[2]?.(false)
  await vi.waitFor(() => {
    expect(host.querySelectorAll("button")).toHaveLength(2)
    expect(get("[aria-busy]").getAttribute("aria-busy")).toBe("false")
  })
  const retry = [...host.querySelectorAll("button")].at(-1)
  retry?.click()
  retry?.click()
  expect(receive).toHaveBeenCalledTimes(4)
  expect(receive).toHaveBeenLastCalledWith([a, c])
  expect(send("paste", a, true)).toBe(true)
  expect(receive).toHaveBeenCalledTimes(4)
})
test("sizes read like a file manager and a broken preview falls back", () => {
  mount(() => (
    <Attachment
      attachment={{
        id: "a",
        name: "shot.png",
        size: 24_300,
        state: "ready",
        mediaType: "image/png",
        url: "https://example.invalid/shot.png",
      }}
    />
  ))
  expect(host.textContent).toContain("24 KB")
  expect(get("[role=status]").className).toContain("sr-only")
  get("main img").dispatchEvent(new Event("error"))
  flush()
  expect(host.querySelector("img")).toBeNull()
})
