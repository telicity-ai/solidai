import "../../demo.css"
import { render } from "@solidjs/web"
import axe from "axe-core"
import { flush, type Element as View } from "solid-js"
import { afterEach, expect, test } from "vitest"
import { userEvent } from "vitest/browser"
import { CodeBlock } from "~/registry/agent/code-block"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import Collapsible from "./collapsible.demo"
import Tooltip from "./tooltip.demo"

const examples = import.meta.glob<() => View>(
  ["./*.demo.tsx", "../agent/code-block.demo.tsx"],
  { eager: true, import: "default" },
)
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
  document.documentElement.classList.remove("dark", "neutral")
})
for (const [path, Demo] of Object.entries(examples)) {
  test(path, async () => {
    mount(Demo)
    const result = await axe.run(host)
    expect(
      result.violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.failureSummary),
      ]),
    ).toEqual([])
    expect(host.clientWidth).toBe(280)
    expect(host.scrollWidth).toBeLessThanOrEqual(280)
  })
}
function luminance(color: string) {
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")
  if (!ctx) throw Error("No canvas")
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)).reduce(
    (sum, c, i) => {
      const v = c / 255
      return (
        sum +
        (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) *
          ([0.2126, 0.7152, 0.0722][i] ?? 0)
      )
    },
    0,
  )
}
for (const dark of [true, false])
  for (const neutral of [true, false]) {
    test(`contrast dark=${dark} neutral=${neutral}`, () => {
      document.documentElement.classList.toggle("dark", dark)
      document.documentElement.classList.toggle("neutral", neutral)
      mount(() => Object.values(examples).map((Demo) => <Demo />))
      for (const input of host.querySelectorAll("textarea")) {
        const a = luminance(getComputedStyle(input, "::placeholder").color)
        const b = luminance(getComputedStyle(host).backgroundColor)
        expect(
          (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
        ).toBeGreaterThanOrEqual(4.5)
      }
      for (const el of host.querySelectorAll("*")) {
        if (
          !el.checkVisibility() ||
          el.matches(":disabled,.sr-only") ||
          !Array.from(el.childNodes).some(
            (node) => node.nodeType === 3 && node.textContent?.trim(),
          )
        )
          continue
        let bg: Element = el
        while (
          getComputedStyle(bg).backgroundColor === "rgba(0, 0, 0, 0)" &&
          bg.parentElement
        )
          bg = bg.parentElement
        const a = luminance(getComputedStyle(el).color),
          b = luminance(getComputedStyle(bg).backgroundColor)
        expect(
          (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
          el.outerHTML,
        ).toBeGreaterThanOrEqual(4.5)
      }
    })
  }
test("button geometry, focus and keyboard controls", async () => {
  mount(() => (
    <>
      <Button>Go</Button>
      <Button size="lg">Next</Button>
      <Checkbox>Check</Checkbox>
      <Collapsible />
      <Tooltip />
    </>
  ))
  const [button, large] = host.querySelectorAll("button")
  if (!button || !large) throw Error("Missing buttons")
  for (const [el, h] of [
    [button, 32],
    [large, 40],
  ] as const) {
    expect(el.offsetHeight).toBe(h)
    expect(getComputedStyle(el).borderRadius).toBe(`${h / 2}px`)
    expect(
      parseFloat(getComputedStyle(el, "::after").height),
    ).toBeGreaterThanOrEqual(44)
  }
  button.focus()
  await userEvent.tab()
  expect(getComputedStyle(large).outlineWidth).toBe("2px")
  expect(getComputedStyle(large).outlineOffset).toBe("2px")
  await userEvent.tab()
  await userEvent.keyboard(" ")
  expect(host.querySelector("input")?.checked).toBe(true)
  await userEvent.tab()
  await userEvent.keyboard("{Enter}")
  expect(host.textContent).toContain("Sample changes")
  await userEvent.tab()
  await expect
    .poll(() => document.querySelector('[role="tooltip"]')?.textContent)
    .toContain("View sample changes")
  await userEvent.keyboard("{Escape}")
  await expect.poll(() => document.querySelector('[role="tooltip"]')).toBeNull()
})
test("long code and title stay inside the card without a layout shift", async () => {
  const code = `${"x".repeat(300)}\n\n`
  mount(() => (
    <CodeBlock
      title={code}
      code={code}
      lang="ts"
      highlight={async (text) =>
        text.split("\n").map((content) => [{ content }])
      }
    />
  ))
  const height = host.offsetHeight
  await expect
    .poll(() => host.querySelector("code span")?.textContent)
    .toBe("x".repeat(300))
  expect(host.offsetHeight).toBe(height)
  expect(host.scrollWidth).toBe(280)
})
