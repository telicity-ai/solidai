import "../../demo.css"
import { render } from "@solidjs/web"
import type { DiffHunk, Step } from "@solidual/core"
import axe from "axe-core"
import { createSignal, flush, type Element as View } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"
import { Autonomy } from "./autonomy"
import { Checkpoint } from "./checkpoint"
import { Diff } from "./diff"
import { PlanReview } from "./plan-review"
import { Queue } from "./queue"
import { TestResults } from "./test-results"

const host = document.createElement("main")
let dispose: () => void
function mount(fn: () => View) {
  host.className = "w-[280px] bg-card text-card-foreground"
  document.body.append(host)
  dispose = render(fn, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
  document.documentElement.classList.remove("dark", "neutral", "light")
})
function get<T extends HTMLElement = HTMLElement>(q: string) {
  const el = host.querySelector<T>(q)
  if (!el) throw Error(q)
  return el
}
function button(name: string) {
  const el = Array.from(host.querySelectorAll("button")).find(
    (x) => (x.getAttribute("aria-label") ?? x.textContent)?.trim() === name,
  )
  if (!el) throw Error(name)
  return el
}
async function settle() {
  await Promise.resolve()
  flush()
  await Promise.resolve()
  flush()
}
async function click(name: string) {
  button(name).click()
  await settle()
}
const samples = import.meta.glob<() => View>(
  [
    "./{diff,plan,plan-review,test-results,queue,checkpoint,autonomy}.demo.tsx",
    "../ui/segmented-control.demo.tsx",
    "../lib/{patch,reorder}.demo.tsx",
  ],
  { eager: true, import: "default" },
)
for (const mode of ["light", "dark", "neutral", "dark neutral"])
  test(`narrow ${mode}`, async () => {
    document.documentElement.classList.add(...mode.split(" "))
    mount(() => (
      <>
        {Object.values(samples).map((Demo) => (
          <Demo />
        ))}
        <Queue
          items={[{ id: "a", text: "x".repeat(200) }]}
          onRemove={() => {}}
          onReorder={() => {}}
          onEdit={() => {}}
          onSendNow={() => {}}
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
test("review preserves edits and restores the deleted handle", async () => {
  const [steps, set] = createSignal<Step[]>(
    ["A", "B"].map((title) => ({
      id: title,
      title,
      kind: "tool",
      state: "queued",
    })),
  )
  const start = vi.fn(async () => {})
  mount(() => (
    <PlanReview
      steps={steps()}
      onChange={(v) => {
        set(v)
      }}
      onStart={start}
    />
  ))
  await click("Edit A")
  const input = get<HTMLInputElement>("input")
  input.value = "  "
  input.dispatchEvent(new Event("input", { bubbles: true }))
  flush()
  expect(button("Save").disabled).toBe(true)
  input.value = "한"
  input.dispatchEvent(new Event("input", { bubbles: true }))
  flush()
  input.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Enter",
      isComposing: true,
      bubbles: true,
    }),
  )
  flush()
  expect(steps()[0]?.title).toBe("A")
  await click("Save")
  await click("Remove 한")
  await click("Undo")
  expect(steps().map((x) => x.title)).toEqual(["한", "B"])
  expect(document.activeElement).toBe(button("Move 한"))
  const go = button("Start")
  go.click()
  go.click()
  await settle()
  expect(start).toHaveBeenCalledOnce()
  expect(get("[data-slot=plan]")).toBeTruthy()
})
test("lift, cancel, commit latest list and handle external removals", async () => {
  const [items, set] = createSignal([
    { id: "1", text: "A" },
    { id: "2", text: "B" },
  ])
  mount(() => (
    <Queue
      items={items()}
      onReorder={(v) => {
        set(v)
      }}
      onRemove={() => {}}
    />
  ))
  const handle = button("Move A")
  handle.focus()
  await userEvent.keyboard(" {ArrowDown}")
  expect(host.textContent).toContain("Moved to 2 of 2")
  await userEvent.keyboard("{Escape}")
  expect(items()[0]?.text).toBe("A")
  await userEvent.keyboard(" {ArrowDown}")
  set(items().map((x) => ({ ...x, text: `${x.text}!` })))
  flush()
  await userEvent.keyboard(" ")
  expect(items()[0]?.text).toBe("B!")
  expect(document.activeElement).toBe(handle)
  await userEvent.keyboard(" ")
  set(items().slice(1))
  flush()
  expect(handle.getAttribute("aria-pressed")).toBe("false")
})
test("restore keeps height, cancels locally and retries", async () => {
  const outerEscape = vi.fn(),
    restore = vi
      .fn()
      .mockRejectedValueOnce(Error())
      .mockResolvedValue(undefined)
  mount(() => (
    <Checkpoint
      checkpoint={{ id: "a", title: "Tests passing", at: 1 }}
      onRestore={restore}
    />
  ))
  host.addEventListener("keydown", outerEscape, { once: true })
  const h = host.offsetHeight
  await click("Restore")
  expect(document.activeElement).toBe(button("Cancel"))
  expect(host.offsetHeight).toBe(h)
  await userEvent.keyboard("{Escape}")
  expect(outerEscape).not.toHaveBeenCalled()
  host.removeEventListener("keydown", outerEscape)
  expect(document.activeElement).toBe(button("Restore"))
  await click("Restore")
  await click("Confirm")
  expect(get("[role=alert]")).toBeTruthy()
  await click("Confirm")
  expect(button("Restored")).toBeTruthy()
  await vi.waitFor(() => expect(button("Restore")).toBeTruthy(), 3000)
  await click("Restore")
  await click("Confirm")
  expect(restore).toHaveBeenCalledTimes(3)
})
test("diff keeps gutters out of selections, retries and undoes", async () => {
  const [decision, set] = createSignal<DiffHunk["decision"]>()
  const save = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockImplementation((_id, d) => {
      set(d)
    })
  mount(() => (
    <Diff
      file={{
        path: "a",
        status: "modified",
        added: 1,
        removed: 1,
        hunks: [
          {
            id: "h",
            decision: decision(),
            lines: [
              { type: "removed", text: "one" },
              { type: "added", text: "two" },
            ],
          },
        ],
      }}
      onDecide={save}
    />
  ))
  const selection = window.getSelection()
  selection?.selectAllChildren(get("[role=region]"))
  expect(selection?.toString()).toBe("one\ntwo")
  selection?.removeAllRanges()
  await click("Accept")
  expect(get("[role=alert]")).toBeTruthy()
  await click("Accept")
  await click("Undo")
  expect(save).toHaveBeenLastCalledWith("h", undefined)
})
test("large diff starts collapsed and scrolls", async () => {
  mount(() => (
    <Diff
      file={{
        path: "a".repeat(200),
        status: "added",
        added: 5000,
        removed: 0,
        hunks: [
          {
            id: "a",
            lines: Array.from({ length: 5000 }, () => ({
              text: "a".repeat(100),
              type: "added",
            })),
          },
        ],
      }}
    />
  ))
  expect(host.querySelector("[role=region]")).toBeNull()
  await click("Show changes")
  const region = get("[role=region]")
  expect(region.tabIndex).toBe(0)
  expect(region.scrollWidth).toBeGreaterThan(region.clientWidth)
  expect(host.scrollWidth).toBe(280)
})
test("confirmed level can still be refused", async () => {
  const change = vi.fn()
  mount(() => (
    <Autonomy
      levels={[
        { value: "a", label: "Ask", description: "Limited" },
        {
          value: "b",
          label: "Full",
          description: "Unrestricted",
          confirm: true,
        },
      ]}
      value="a"
      onValueChange={change}
    />
  ))
  button("Ask").focus()
  await userEvent.keyboard("{ArrowRight}")
  expect(change).not.toHaveBeenCalled()
  await click("Confirm")
  expect(change).toHaveBeenCalledWith("b")
  expect(button("Ask").getAttribute("aria-checked")).toBe("true")
})
test("empty and running reports count duplicate names independently", () => {
  const [show, set] = createSignal(false)
  mount(() => (
    <TestResults
      report={{
        cases: show()
          ? [
              { id: "a", title: "same", state: "running" },
              { id: "b", title: "same", state: "failed" },
            ]
          : [],
      }}
    />
  ))
  expect(host.textContent).toContain("0 tests")
  set(true)
  flush()
  expect(host.textContent).toMatch(/2 tests.*Failed.*Running/)
})
test("queue confirmation is local and retryable", async () => {
  const remove = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValue(undefined)
  mount(() => (
    <Queue
      items={[{ id: "1", text: "Message" }]}
      onRemove={remove}
      onReorder={() => {}}
    />
  ))
  const height = host.offsetHeight
  await click("Remove Message")
  expect(document.activeElement).toBe(button("Cancel"))
  expect(host.offsetHeight).toBe(height)
  await userEvent.keyboard("{Escape}")
  expect(document.activeElement).toBe(button("Move Message"))
  expect(remove).not.toHaveBeenCalled()
  await click("Remove Message")
  await click("Remove")
  expect(get("[role=alert]")).toBeTruthy()
  await click("Remove")
  expect(remove).toHaveBeenCalledTimes(2)
})
test("owner may refuse a drop, or add items during a lift", async () => {
  const change = vi.fn()
  const [items, set] = createSignal([
    { id: "a", text: "One" },
    { id: "b", text: "Two" },
  ])
  mount(() => <Queue items={items()} onRemove={() => {}} onReorder={change} />)
  button("Move One").focus()
  await userEvent.keyboard(" {ArrowDown} ")
  expect(change).toHaveBeenCalledOnce()
  expect(get("[role=status]").textContent).toBe("Position unchanged")
  await userEvent.keyboard(" {ArrowDown}")
  set([...items(), { id: "c", text: "Three" }])
  flush()
  expect(get("[role=status]").textContent).toContain("cancelled")
})
for (const pointerType of ["mouse", "touch"])
  test(`${pointerType} drag scrolls and releases listeners`, async () => {
    const [items, set] = createSignal(
      Array.from({ length: 15 }, (_, i) => ({
        id: String(i),
        text: String(i),
      })),
    )
    const change = vi.fn((next: ReturnType<typeof items>) => {
      set(next)
    })
    mount(() => (
      <div style={{ height: "150px", overflow: "auto" }}>
        <Queue items={items()} onRemove={() => {}} onReorder={change} />
      </div>
    ))
    const scroller = get("div")
    const handle = button("Move 0")
    expect(getComputedStyle(handle).touchAction).toBe("none")
    expect(getComputedStyle(scroller).touchAction).toBe("auto")
    function fire(target: EventTarget, type: string, y: number) {
      target.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 1,
          pointerType,
          bubbles: true,
          clientY: y,
        }),
      )
    }
    fire(handle, "pointerdown", handle.getBoundingClientRect().top + 5)
    const y = scroller.getBoundingClientRect().bottom - 5
    fire(window, "pointermove", y)
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    )
    expect(scroller.scrollTop).toBeGreaterThan(0)
    fire(window, "pointerup", y)
    await settle()
    expect(change).toHaveBeenCalledOnce()
    expect(items()[0]?.id).toBe("1")
    expect(document.activeElement).toBe(handle)
    fire(handle, "pointerdown", y)
    dispose()
    dispose = () => {}
    fire(window, "pointerup", 0)
    expect(change).toHaveBeenCalledOnce()
  })
test("empty plan cannot start until a step is added and saved", async () => {
  const [steps, set] = createSignal<Step[]>([])
  mount(() => (
    <PlanReview
      steps={steps()}
      onChange={(next) => {
        set(next)
      }}
      onStart={() => {}}
    />
  ))
  expect(button("Start").disabled).toBe(true)
  await click("Add step")
  expect(document.activeElement).toBe(get("input"))
  await click("Save")
  expect(button("Start").disabled).toBe(false)
})
test("late failure cannot change a replacement checkpoint", async () => {
  const [id, set] = createSignal("one")
  let reject!: () => void
  const pending = new Promise<void>((_, fail) => {
    reject = () => fail(Error())
  })
  mount(() => (
    <Checkpoint
      checkpoint={{ id: id(), title: id(), at: 1 }}
      onRestore={() => pending}
    />
  ))
  await click("Restore")
  await click("Confirm")
  set("two")
  flush()
  reject()
  await settle()
  expect(host.querySelector("[role=alert]")).toBeNull()
  expect(button("Restore").closest("[inert]")).toBeNull()
})
test("queue keeps the draft after a failed edit", async () => {
  const edit = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValue(undefined)
  mount(() => (
    <Queue
      items={[{ id: "a", text: "First" }]}
      onReorder={() => {}}
      onRemove={() => {}}
      onEdit={edit}
    />
  ))
  await click("Edit First")
  const input = get<HTMLInputElement>("input")
  input.value = "Updated"
  input.dispatchEvent(new Event("input", { bubbles: true }))
  flush()
  await click("Save")
  expect(input.value).toBe("Updated")
  expect(get("[role=alert]")).toBeTruthy()
  await click("Save")
  expect(edit).toHaveBeenLastCalledWith("a", "Updated")
  expect(host.querySelector("input")).toBeNull()
})
test("rows preview the drop and settle without a replayed slide", async () => {
  const [items, set] = createSignal(
    ["One", "Two\nlines", "Three"].map((text) => ({ id: text, text })),
  )
  mount(() => (
    <Queue
      items={items()}
      onReorder={(v) => {
        set(v)
      }}
      onRemove={() => {}}
    />
  ))
  const tops = () =>
    [...host.querySelectorAll<HTMLElement>("[data-reorder-row]")]
      .map((row) => ({
        id: row.dataset.id,
        top: Math.round(row.getBoundingClientRect().top),
      }))
      .sort((a, b) => a.top - b.top)
  const height = host.offsetHeight
  button("Move One").focus()
  await userEvent.keyboard(" {ArrowDown}{ArrowDown}")
  await vi.waitFor(() =>
    expect(tops().map((r) => r.id)).toEqual(["Two\nlines", "Three", "One"]),
  )
  await new Promise((r) => setTimeout(r, 200))
  const preview = tops()
  expect(host.offsetHeight).toBe(height)
  await userEvent.keyboard(" ")
  expect(items().at(-1)?.id).toBe("One")
  expect(tops()).toEqual(preview)
})
test("lines carry only the numbers they have", () => {
  mount(() => (
    <Diff
      file={{
        path: "a.ts",
        status: "modified",
        added: 1,
        removed: 0,
        hunks: [
          { id: "1", lines: [{ type: "added", text: "one" }] },
          {
            id: "2",
            header: "@@ -9 +12,2 @@",
            lines: [{ type: "context", text: "two" }],
          },
        ],
      }}
    />
  ))
  const gutters = [...host.querySelectorAll<HTMLElement>("[data-gutter]")]
  expect(gutters.map((el) => el.dataset.gutter)).toEqual([" 9 12"])
})
test("an inert page keeps showing what the components say", () => {
  mount(() => (
    <div inert>
      <Checkpoint
        checkpoint={{ id: "a", title: "Tests passing", at: 1 }}
        onRestore={() => {}}
      />
      <Queue
        items={[{ id: "a", text: "Hello" }]}
        onReorder={() => {}}
        onRemove={() => {}}
      />
    </div>
  ))
  const visible = (text: string) =>
    [...host.querySelectorAll<HTMLElement>("span,button")].some(
      (el) =>
        el.textContent?.trim() === text &&
        getComputedStyle(el).visibility === "visible",
    )
  expect(visible("Tests passing")).toBe(true)
  expect(visible("Hello")).toBe(true)
  expect(visible("Cancel")).toBe(false)
})
