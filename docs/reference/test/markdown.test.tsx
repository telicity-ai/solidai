import { createSignal, flush } from "solid-js"
import { render } from "@solidjs/web"
import { expect, test } from "vitest"
import { Markdown, safeHref } from "../src/markdown"
import { byAttention, needsYou, formatDuration, formatTokens, summarize } from "../src/core"
const mount = (start: string) => { const el = document.createElement("div"); const [text, set] = createSignal(start); const dispose = render(() => <Markdown text={text()} />, el); flush(); return { el, set: (v: string) => { set(v); flush() }, dispose } }
test("finished blocks keep their DOM while text streams in", () => {
  const full = "# Plan\n\nFirst **bold** paragraph.\n\n- one\n- two `x`\n\n```ts\nconst a = 1\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nLast [link](https://a.dev)."
  const { el, set } = mount(""); let p: Element | null = null
  for (let i = 1; i <= full.length; i++) { set(full.slice(0, i)); if (full.slice(0, i).endsWith("- one")) p = el.querySelector("p") }
  expect(p).toBeTruthy(); expect(el.querySelector("p")).toBe(p)
  const whole = mount(full); expect(el.innerHTML).toBe(whole.el.innerHTML)
  expect(el.innerHTML).toMatchInlineSnapshot(`"<div role="heading" aria-level="3" data-depth="1">Plan</div><p>First <strong>bold</strong> paragraph.</p><ul><li>one</li><li>two <code>x</code></li></ul><pre><code>const a = 1</code></pre><div data-slot="table"><table><thead><tr><th scope="col">a</th><th scope="col">b</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table></div><p>Last <a target="_blank" rel="noopener noreferrer" href="https://a.dev">link</a>.</p>"`)
})
test("unsafe input", () => {
  const { el } = mount('<img src=x onerror=alert(1)>\n\nhi <b onclick=x>there</b> [a](javascript:alert(1)) [b](java&#115;cript:alert(1)) [c](data:text/html,x) [d](//evil.dev) [e](/docs) [f](https://a.dev/?a=1&amp;b=2) ![pic](https://a.dev/x.png) AT&amp;T 1 &lt; 2')
  expect(el.querySelectorAll("img,b,[onclick]").length).toBe(0)
  expect([...el.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(["/docs", "https://a.dev/?a=1&b=2"])
  expect(el.textContent).toContain("AT&T 1 < 2")
  for (const bad of ["JaVaScRiPt:x", "java\nscript:x", " javascript:x", "vbscript:x", "file:///etc", "\\\\evil", ""]) expect(safeHref(bad)).toBeUndefined()
  for (const ok of ["https://a.dev", "mailto:a@b.c", "#x", "docs/a:b"]) expect(safeHref(ok)).toBe(ok)
})
test("core helpers", () => {
  expect([0, 48_900, 252_000, 240_000, 7_500_000].map(formatDuration)).toEqual(["0s", "48s", "4m 12s", "4m", "2h 5m"])
  expect([812, 4100, 124_000, 999_600, 1_240_000].map(formatTokens)).toEqual(["812", "4.1k", "124k", "1M", "1.2M"])
  expect(summarize(["done", "running", "waiting"])).toBe("waiting"); expect(summarize([])).toBe("done"); expect(summarize(["done", "failed"])).toBe("failed")
  const run = (id: string, state: any, endedAt = 0) => ({ id, title: id, state, endedAt })
  expect([run("a", "done", 1), run("b", "running"), run("c", "failed", 9), run("d", "waiting")].sort(byAttention).map((r) => r.id)).toEqual(["d", "b", "c", "a"])
  const parent = { ...run("p", "running"), runs: [{ ...run("q", "waiting"), runs: [run("r", "waiting"), run("s", "waiting")] }] }
  expect(needsYou(parent)).toBe(2); expect([run("z", "running", 99), parent].sort(byAttention)[0]!.id).toBe("p")
})
test("streaming ends the same as rendering at once", () => {
  const parts = ["# T *x*", "See [docs][a] and **[more][a]**.", "[a]: https://a.dev", "- a\n- b\n  - c", "1. x\n2. y", "> q\n> r", "```js\nlet a = 1\n```", "~~s~~ `c` _e_", "| a | b |\n|---|---|\n| 1 | **2** |", "Title\n===", "---", "<div>raw</div>", "a  \nb", "![i](x.png) &amp; [j](javascript:x)", "    indented", "* one\n\n  two"]
  let seed = 7; const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n
  for (let n = 0; n < 60; n++) {
    const doc = Array.from({ length: 2 + rnd(5) }, () => parts[rnd(parts.length)]).join(rnd(4) ? "\n\n" : "\n")
    const live = mount(""); for (let i = 0; i <= doc.length; i += 1 + rnd(6)) live.set(doc.slice(0, i)); live.set(doc)
    const whole = mount(doc); expect(live.el.innerHTML, doc).toBe(whole.el.innerHTML); live.dispose(); whole.dispose()
  }
})
