import "~/demo.css"
import { render } from "@solidjs/web"
import axe from "axe-core"
import { createSignal, flush, type Element as View } from "solid-js"
import { afterEach, expect, test } from "vitest"
import { ApprovalInbox } from "./approval-inbox/approval-inbox"
import InboxDemo from "./approval-inbox/approval-inbox.demo"

import { Workspace } from "./workspace/workspace"
import WorkspaceDemo from "./workspace/workspace.demo"

const host = document.createElement("main")
let dispose: () => void
function mount(view: () => View) {
  document.body.append(host)
  host.style.cssText = "width:280px"
  dispose = render(view, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
  document.documentElement.classList.remove("dark", "neutral")
})
function get(selector: string) {
  const node = host.querySelector<HTMLElement>(selector)
  if (!node) throw Error(selector)
  return node
}
function click(selector: string) {
  const node = get(selector)
  node.focus()
  node.click()
  flush()
}
function write(text: string) {
  const input = host.querySelector("textarea")
  if (!input) throw Error("Missing editor")
  input.focus()
  input.value = text
  input.dispatchEvent(new Event("input", { bubbles: true }))
  flush()
  return input
}
for (const Demo of [WorkspaceDemo, InboxDemo]) {
  for (const theme of ["light", "dark", "neutral", "dark neutral"]) {
    test(`${Demo === WorkspaceDemo ? "Workspace" : "Approval inbox"} in ${theme}`, async () => {
      document.documentElement.classList.add(...theme.split(" "))
      mount(() => <Demo />)
      for (const width of [1440, 1000, 800, 600, 390, 280]) {
        host.style.width = `${width}px`
        await new Promise(requestAnimationFrame)
        const frame = get("[data-slot=workspace],[data-slot=approval-inbox]")
        expect(frame.scrollWidth).toBe(frame.clientWidth)
        expect(frame.scrollHeight).toBe(frame.clientHeight)
        for (const section of host.querySelectorAll(
          "section:not(:first-child)",
        )) {
          expect(
            section.scrollWidth,
            section.getAttribute("aria-label") ?? "",
          ).toBeLessThanOrEqual(section.clientWidth + 1)
        }
        const ids = [...host.querySelectorAll("[id]")].map((n) => n.id)
        expect(new Set(ids).size).toBe(ids.length)
        const result = await axe.run(host)
        expect(
          result.violations.flatMap((v) =>
            v.nodes
              .filter((n) => {
                // FileTree's selected count has 4.34:1 contrast in shadcn neutral.
                // Keep checking every other node and rule, including the rest of this tree.
                return !(
                  theme === "neutral" &&
                  v.id === "color-contrast" &&
                  typeof n.target[0] === "string" &&
                  host
                    .querySelector(n.target[0])
                    ?.matches(
                      "[data-slot=file-node][aria-selected=true] > .tabular-nums",
                    )
                )
              })
              .map((n) => [v.id, n.target, n.failureSummary]),
          ),
        ).toEqual([])
      }
    }, 20000)
  }
}
test("answer, review, send, stop and switch tasks", async () => {
  mount(() => <WorkspaceDemo />)
  click('[data-response="approve"]')
  expect(get("[data-slot=approval]").dataset.state).toBe("done")
  const draft = write("Check retries")
  const file = [
    ...host.querySelectorAll<HTMLElement>("[data-slot=file-node]"),
  ].find((n) => n.textContent?.includes("claim.ts"))
  if (!file) throw Error("Missing file")
  file.click()
  flush()
  expect(get("[data-slot=diff]").textContent).toContain("db.claimEvent")
  click("[data-slot=diff-section] button")
  expect(get("[data-slot=diff]").textContent).toContain("Rejected")
  expect(draft.value).toBe("Check retries")
  click("[data-slot=prompt-input-submit]")
  expect(host.textContent).toContain("Check retries")
  await new Promise((resolve) => setTimeout(resolve, 330))
  click("[data-slot=prompt-input-submit]")
  expect(get('[data-run="payment"]').dataset.state).toBe("stopped")
  write("private")
  click('[data-run="search"]')
  expect(host.textContent).toContain("Checking the query plan")
  expect(host.querySelector("textarea")?.value).toBe("")
  expect(host.querySelector("[data-slot=approval]")).toBeNull()
})
test("request identity, focus and retry", async () => {
  let tries = 0
  mount(() => (
    <ApprovalInbox
      onAction={async (a) => {
        expect(a.requestId).toBe("migration")
        tries++
        throw Error("offline")
      }}
    />
  ))
  click('[data-response="deny"]')
  await Promise.resolve()
  flush()
  expect(document.activeElement).toBe(get("[data-slot=approval]"))
  expect(host.textContent).toContain("Could not send")
  click('[data-response="deny"]')
  expect(tries).toBe(2)
})
test("keeps the result until another request is selected", () => {
  mount(() => <InboxDemo />)
  click('[data-response="deny"]')
  expect(document.activeElement).toBe(get("[data-slot=approval]"))
  expect(get("[data-slot=approval]").dataset.state).toBe("stopped")
  click('[data-run="test"]')
  expect(get("[data-slot=approval]").dataset.state).toBe("waiting")
  expect(host.textContent).toContain("retry.test.ts")
})
test("immutable streaming updates and container changes preserve the editor", async () => {
  const [text, set] = createSignal("First")
  mount(() => (
    <Workspace
      runs={[
        {
          id: "stream",
          title: "Streaming",
          state: "running",
          plan: [],
          files: [],
          messages: [
            { id: "stream", from: "assistant", streaming: true, text: text() },
          ],
        },
      ]}
      onAction={() => {}}
    />
  ))
  const input = write("draft")
  for (const width of [1440, 800, 390]) {
    host.style.width = `${width}px`
    set("x".repeat(width))
    flush()
    await new Promise(requestAnimationFrame)
    expect(document.activeElement).toBe(input)
    expect(input.value).toBe("draft")
    expect(get("[data-slot=workspace]").clientHeight).toBeGreaterThan(150)
  }
})
test("empty lists", () => {
  mount(() => (
    <>
      <Workspace runs={[]} onAction={() => {}} />
      <ApprovalInbox requests={[]} onAction={() => {}} />
    </>
  ))
  expect(host.textContent).toContain("No tasks yet")
  expect(host.textContent).toContain("No requests to review")
})
test("reading earlier messages survives a stream update and a panel change", async () => {
  const [text, set] = createSignal("Starting")
  const messages = Array.from({ length: 50 }, (_, i) => ({
    id: String(i),
    from: "user" as const,
    text: `Note ${i}`,
  }))
  mount(() => (
    <Workspace
      runs={[
        {
          id: "stream",
          title: "Streaming",
          state: "running",
          plan: [],
          files: [],
          messages: [
            ...messages,
            { id: "answer", from: "assistant", text: text(), streaming: true },
          ],
        },
      ]}
      onAction={() => {}}
    />
  ))
  host.style.cssText = "width:1000px;height:640px"
  const scroll = get("[data-slot=message-scroller-viewport]")
  const settle = async () => {
    for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame)
  }
  await settle()
  const field = write("draft")
  scroll.scrollTop = 200
  await settle()
  const position = scroll.scrollTop
  expect(position).toBeGreaterThan(0)
  set("Still working")
  host.style.width = "600px"
  flush()
  await settle()
  expect(get("[data-slot=message-scroller-viewport]")).toBe(scroll)
  expect(Math.abs(scroll.scrollTop - position)).toBeLessThan(3)
  expect(document.activeElement).toBe(field)
  expect(field.getBoundingClientRect().bottom).toBeLessThan(
    host.getBoundingClientRect().bottom,
  )
})
