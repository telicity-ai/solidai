import "~/demo.css"
import { render } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { assert, expect, test, vi } from "vitest"
import { StreamText } from "./stream-text"

test.each([
  "Hello **world**",
  "- first\n- last",
  "- first\n  - last",
  "```ts\nhello\n```",
  "| A | B |\n|---|---|\n| one | two |",
  "> hello",
  "# hello",
  "",
  "```ts\nhello",
])("caret after %j", (text) => {
  const host = document.body.appendChild(document.createElement("div"))
  host.style.width = "280px"
  const [busy, set] = createSignal(false)
  const dispose = render(
    () => <StreamText text={text} streaming={busy()} />,
    host,
  )
  try {
    flush()
    const before = host.offsetHeight
    const range = document.createRange()
    range.selectNodeContents(host)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    const copy = selection?.toString()
    set(true)
    flush()
    expect(host.offsetHeight).toBe(before)
    expect(selection?.toString()).toBe(copy)
    const cursor = host.querySelector("[data-slot=stream-text-cursor]")
    assert(cursor)
    const rect = cursor.getBoundingClientRect()
    expect(rect.width).toBe(7)
    if (text) {
      const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT)
      let last: Node | undefined
      while (walker.nextNode())
        if (walker.currentNode.textContent) last = walker.currentNode
      assert(last)
      range.selectNodeContents(last)
      const end = Array.from(range.getClientRects()).at(-1)
      assert(end)
      expect(Math.abs(end.right - rect.left)).toBeLessThan(1)
      expect(
        Math.abs(end.top + end.height / 2 - rect.top - rect.height / 2),
      ).toBeLessThan(4)
    } else {
      expect(rect.left).toBe(host.getBoundingClientRect().left)
      expect(rect.top).toBe(host.getBoundingClientRect().top + 3)
    }
  } finally {
    dispose()
    host.remove()
  }
})
test("one code mount keeps focus, scroll and copy feedback", async () => {
  const host = document.body.appendChild(document.createElement("div"))
  host.style.width = "280px"
  const writeText = vi.fn(async (_text: string) => {})
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  })
  const [code, set] = createSignal("x".repeat(300))
  let mounts = 0
  const observer = new MutationObserver((records) => {
    for (const record of records)
      for (const node of record.addedNodes)
        if (node instanceof Element)
          mounts +=
            Number(node.matches("[data-slot=code-block]")) +
            node.querySelectorAll("[data-slot=code-block]").length
  })
  observer.observe(host, { childList: true, subtree: true })
  const dispose = render(
    () => <StreamText streaming text={`\`\`\`js\n${code()}`} />,
    host,
  )
  try {
    flush()
    const pre = host.querySelector("pre")
    const button = host.querySelector("button")
    assert(pre && button)
    button.focus()
    button.click()
    await Promise.resolve()
    flush()
    pre.scrollLeft = 100
    for (let i = 0; i < 4; i++) {
      set((x) => `${x}a`)
      flush()
      await Promise.resolve()
    }
    expect(mounts).toBe(1)
    expect(host.querySelector("pre")).toBe(pre)
    expect(pre.scrollLeft).toBe(100)
    expect(document.activeElement).toBe(button)
    expect(button.dataset.state).toBe("copied")
    button.click()
    expect(writeText).toHaveBeenLastCalledWith(code())
  } finally {
    observer.disconnect()
    dispose()
    host.remove()
    Reflect.deleteProperty(navigator, "clipboard")
  }
})
