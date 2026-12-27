import { render } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { highlight } from "../lib/highlight"
import { CodeBlock, type HighlightedLine } from "./code-block"

const host = document.createElement("div")
let dispose: (() => void) | undefined
afterEach(() => {
  dispose?.()
  dispose = undefined
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
test("debounces streaming code, ignores stale tokens and escapes markup", async () => {
  vi.useFakeTimers()
  const [code, setCode] = createSignal("old")
  const late = Promise.withResolvers<HighlightedLine[]>()
  const paint = vi.fn(async (text: string) =>
    text === "old" ? late.promise : [[{ content: text }]],
  )
  dispose = render(
    () => <CodeBlock code={code()} lang="ts" highlight={paint} />,
    host,
  )
  flush()
  await vi.advanceTimersByTimeAsync(149)
  expect(paint).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  setCode("partial")
  flush()
  await vi.advanceTimersByTimeAsync(120)
  setCode("<img>")
  flush()
  await vi.advanceTimersByTimeAsync(150)
  flush()
  expect(paint).toHaveBeenCalledTimes(2)
  late.resolve([[{ content: "old" }]])
  await vi.advanceTimersByTimeAsync(0)
  flush()
  expect(host.querySelector("code span")?.textContent).toBe("<img>")
  expect(host.querySelector("img")).toBeNull()
  setCode("")
  flush()
  expect(host.querySelector("code")?.textContent).toBe("")
})
test("announces only successful copies for 1600ms", async () => {
  vi.useFakeTimers()
  const writeText = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValue(undefined)
  vi.stubGlobal("navigator", { clipboard: { writeText } })
  dispose = render(() => <CodeBlock code="sample" />, host)
  flush()
  for (const message of ["", "Copied"]) {
    host.querySelector("button")?.click()
    await vi.advanceTimersByTimeAsync(0)
    flush()
    expect(writeText).toHaveBeenCalledWith("sample")
    expect(host.querySelector('[role="status"]')?.textContent).toBe(message)
  }
  await vi.advanceTimersByTimeAsync(1600)
  flush()
  expect(host.querySelector('[role="status"]')?.textContent).toBe("")
})
test("Shiki loads TypeScript on demand and preserves the source", async () => {
  const code = "const value = 1"
  const tokens = (await highlight(code, "ts")).flat()
  expect(tokens.some((t) => "muted" in t && t.muted)).toBe(true)
  expect(tokens.map((t) => t.content).join("")).toBe(code)
})
