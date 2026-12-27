import { render } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { expect, test } from "vitest"
import { Markdown } from "../src/index"

test("selection in growing and finished text survives new chunks", () => {
  const host = document.body.appendChild(document.createElement("div"))
  const [text, set] = createSignal("Select **these words**. Next")
  const dispose = render(() => <Markdown text={text()} />, host)
  try {
    flush()
    const target = host.querySelector("strong")?.firstChild
    if (!target) throw Error("Missing text")
    const selection = window.getSelection()
    selection?.setBaseAndExtent(target, 1, target, 9)
    for (const chunk of [
      " line",
      " grows",
      "\n\n[link][a]",
      "\n\n[a]: /docs",
    ]) {
      set((s) => s + chunk)
      flush()
      expect(selection?.anchorNode).toBe(target)
      expect(selection?.toString()).toBe("hese wor")
    }
  } finally {
    dispose()
    host.remove()
  }
})

test("one update to a 50,000-character answer with a growing code fence", () => {
  const host = document.body.appendChild(document.createElement("div"))
  const paragraph =
    "A paragraph with **bold** and [docs](/docs). More text and code `x`.\n\n"
  const prefix = `${paragraph.repeat(500).slice(0, 29992)}\n\n\`\`\`ts\n`
  const answer = prefix + "let n = 1\n".repeat(2000)
  expect(answer.length).toBe(50000)
  const [text, set] = createSignal(answer.slice(0, -100))
  const dispose = render(() => <Markdown text={text()} />, host)
  try {
    flush()
    const code = host.querySelector("pre code")
    const start = performance.now()
    set(answer)
    flush()
    const elapsed = performance.now() - start
    expect(host.querySelector("pre code")).toBe(code)
    expect(code?.textContent?.trimEnd().length).toBe(19999)
    console.log("50k parse and DOM update (ms)", elapsed, navigator.userAgent)
  } finally {
    dispose()
    host.remove()
  }
})
