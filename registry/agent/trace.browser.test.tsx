import "../../demo.css"
import { render } from "@solidjs/web"
import axe from "axe-core"
import { createSignal, flush, type Element as View } from "solid-js"
import { afterEach, expect, test } from "vitest"
import { userEvent } from "vitest/browser"
import { Reasoning } from "./reasoning"
import { Terminal } from "./terminal"
import { Trace } from "./trace"

const host = document.createElement("main")
let dispose: () => void
function mount(fn: () => View) {
  document.body.append(host)
  host.className = "w-[280px] bg-card text-card-foreground"
  dispose = render(fn, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
  document.documentElement.classList.remove("dark", "neutral", "light")
})
const samples = import.meta.glob<() => View>(
  [
    "./{trace,tool,terminal,state-icon,subagent,reasoning}.demo.tsx",
    "../lib/ansi.demo.tsx",
    "../lib/stick-to-bottom.demo.tsx",
  ],
  { eager: true, import: "default" },
)
for (const mode of ["light", "dark", "neutral", "dark neutral"]) {
  test(`narrow examples in ${mode}`, async () => {
    document.documentElement.classList.add(...mode.split(" "))
    mount(() => (
      <>
        {Object.values(samples).map((Demo) => (
          <Demo />
        ))}
        <Trace
          steps={[
            {
              id: "a",
              title: "x".repeat(200),
              kind: "tool",
              state: "failed",
              error: "/root/".repeat(100),
            },
          ]}
        />
        <Terminal
          state="failed"
          exitCode={1}
          cwd={"/path/".repeat(100)}
          command={"x".repeat(200)}
          output={"x".repeat(5000)}
        />
      </>
    ))
    expect(host.scrollWidth).toBe(280)
    const result = await axe.run(host)
    expect(
      result.violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.failureSummary),
      ]),
    ).toEqual([])
  })
}
test("ANSI colors stay readable when the app sets only .dark", async () => {
  document.documentElement.classList.add("dark")
  document.documentElement.style.colorScheme = "light"
  try {
    mount(() => (
      <Terminal
        command="test"
        state="done"
        output={Array.from({ length: 8 }, (_, i) => `\x1b[3${i}mcolor`).join(
          "\n",
        )}
      />
    ))
    const { violations } = await axe.run(host)
    expect(violations.map((v) => v.id)).toEqual([])
  } finally {
    document.documentElement.style.colorScheme = ""
  }
})
const frame = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  )
test("keeps selection and scroll on append and follows at the end", async () => {
  const [out, set] = createSignal("line\n".repeat(100000))
  mount(() => <Terminal command="test" output={out()} state="running" />)
  await frame()
  const log = host.querySelector<HTMLElement>("[role=log]")
  if (!log) throw Error("Missing log")
  expect(log.scrollTop).toBeGreaterThan(0)
  log.scrollTop = 1000
  await frame()
  const lines = () => log.querySelectorAll("[data-slot=terminal-line]")
  const old = lines()
  expect(old).toHaveLength(1000)
  const selection = window.getSelection()
  if (!selection || !old[50]) throw Error("Missing selection or output")
  selection.selectAllChildren(old[50])
  const selected = selection.toString()
  const start = performance.now()
  for (let i = 0; i < 50; i++) {
    set((v) => `${v}x`)
    flush()
  }
  console.log("50 terminal appends (ms)", performance.now() - start)
  await frame()
  const current = lines()
  expect(current.length).toBe(999)
  expect(Array.from(current).every((line, i) => line === old[i + 1])).toBe(true)
  expect(selection.toString()).toBe(selected)
  expect(log.scrollTop).toBeLessThanOrEqual(1000)
  expect(log.scrollTop).toBeGreaterThan(900)
  log.scrollTop = log.scrollHeight
  await frame()
  set((v) => `${v}\n<img>\n`)
  flush()
  await frame()
  expect(log.querySelector("img")).toBeNull()
  expect(log.scrollTop + log.clientHeight).toBe(log.scrollHeight)
})
test("late details do not steal focus and support Enter and Space", async () => {
  const [text, set] = createSignal("")
  mount(() => (
    <>
      <button type="button">Before</button>
      <Reasoning state="running" text={text()} />
    </>
  ))
  const before = host.querySelector("button")
  if (!before) throw Error("Missing button")
  before.focus()
  expect(host.querySelectorAll("button")).toHaveLength(1)
  set("notes")
  flush()
  expect(document.activeElement).toBe(before)
  await userEvent.tab()
  const trigger = host.querySelectorAll("button")[1]
  expect(document.activeElement).toBe(trigger)
  await userEvent.keyboard("{Enter}")
  expect(trigger?.getAttribute("aria-expanded")).toBe("true")
  await userEvent.keyboard(" ")
  expect(trigger?.getAttribute("aria-expanded")).toBe("false")
})
test("reveals earlier output and resets the parser on replacement", () => {
  const [output, set] = createSignal(`first\n${"line\n".repeat(1000)}`)
  mount(() => (
    <Terminal state="failed" exitCode={1} command="test" output={output()} />
  ))
  const log = host.querySelector("[role=log]")
  expect(log?.textContent).not.toContain("first")
  host.querySelectorAll("button")[1]?.click()
  flush()
  expect(log?.textContent).toContain("first")
  expect(document.activeElement).toBe(log)
  expect(log?.scrollTop).toBe(0)
  set("\x1b[1;31m<img>")
  flush()
  expect(log?.textContent).toBe("<img>")
  expect(log?.querySelector("img")).toBeNull()
  expect(log?.getAttribute("aria-busy")).toBe("false")
  expect(host.querySelector("[role=status]")?.textContent).toContain(
    "Exited with 1",
  )
})
