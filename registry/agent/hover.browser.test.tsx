import "../../demo.css"
import { render } from "@solidjs/web"
import type { StepState } from "@solidual/core"
import axe from "axe-core"
import { flush } from "solid-js"
import { afterEach, expect, test } from "vitest"
import { userEvent } from "vitest/browser"
import { Command } from "~/registry/ui/command"
import { AgentInbox } from "./agent-inbox"
import { AgentTree } from "./agent-tree"
import { FileTree } from "./file-tree"
import { Recap } from "./recap"
import { Waterfall } from "./waterfall"

const host = document.createElement("main")
let dispose: () => void
afterEach(() => {
  dispose()
  host.remove()
  document.documentElement.classList.remove("light", "dark", "neutral")
})
const states: StepState[] = [
  "running",
  "queued",
  "done",
  "waiting",
  "stopped",
  "failed",
]
const runs = states.map((state) => ({ state, id: state, title: state }))
const spans = runs.map((r) => ({ ...r, startedAt: 0, endedAt: 1000 }))
for (const mode of ["light", "dark", "neutral", "dark neutral"]) {
  test(`text on a row under the pointer keeps its contrast in ${mode}`, async () => {
    document.documentElement.classList.add(...mode.split(" "))
    document.body.append(host)
    host.className = "w-[400px] bg-card text-card-foreground"
    dispose = render(
      () => (
        <>
          <AgentInbox runs={runs} />
          <AgentTree
            run={{ id: "all", title: "all", state: "running", runs }}
          />
          <FileTree
            files={[
              {
                path: "b.ts",
                from: "a.ts",
                status: "renamed",
                added: 0,
                removed: 0,
              },
              { path: "c.ts", status: "added", added: 1, removed: 0 },
            ]}
          />
          <Recap runs={runs} since={0} onOpen={() => {}} />
          <Waterfall spans={spans} now={1000} />
          <Command
            options={["a", "b"].map((id) => ({ id, name: id, hint: "hint" }))}
            onSelect={() => {}}
          />
        </>
      ),
      host,
    )
    flush()
    const rows = [
      ...host.querySelectorAll<HTMLElement>(
        "[role=treeitem], [role=option], button[data-slot=inbox-row], button[data-slot=recap-row]",
      ),
    ]
    expect(rows).toHaveLength(6 + 7 + 2 + 4 + 6 + 2)
    const bad: string[] = []
    for (const row of rows) {
      await userEvent.hover(row)
      expect(row.matches(":hover")).toBe(true)
      const result = await axe.run(row, { runOnly: "color-contrast" })
      for (const v of result.violations)
        for (const n of v.nodes)
          bad.push(
            `${row.closest("[data-slot]:not([data-slot$=row])")?.getAttribute("data-slot")} ${row.textContent} ${n.any[0]?.message}`,
          )
    }
    expect(bad).toEqual([])
  })
}
