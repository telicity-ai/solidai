import { render } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { expect, test } from "vitest"
import { Markdown } from "../src/index"

test("selection in finished text survives new chunks", () => {
  const host = document.body.appendChild(document.createElement("div"))
  const [text, set] = createSignal("Select **these words**.\n\nNext")
  const dispose = render(() => <Markdown text={text()} />, host)
  try {
    flush()
    const target = host.querySelector("strong")?.firstChild
    if (!target) throw Error("Missing text")
    const selection = window.getSelection()
    selection?.setBaseAndExtent(target, 1, target, 9)
    for (const chunk of [" line", "\n\n[link][a]", "\n\n[a]: /docs"]) {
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
