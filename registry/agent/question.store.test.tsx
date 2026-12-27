import { render } from "@solidjs/web"
import { createStore, flush } from "solid-js"
import { expect, test } from "vitest"
import { Question } from "./question"

// Development warnings fail the run, so rendering is the check.
test("questions may come from a store", () => {
  const host = document.createElement("main")
  document.body.append(host)
  const [list, update] = createStore([
    {
      id: "retry",
      title: "Skip the test?",
      options: [
        { value: "fix", label: "Fix it" },
        { value: "skip", label: "Skip" },
      ],
    },
  ])
  const dispose = render(
    () => <Question questions={list} state="waiting" onSubmit={() => {}} />,
    host,
  )
  flush()
  update((draft) => {
    draft[0]?.options.push({ value: "later", label: "Later" })
  })
  flush()
  expect(
    [...host.querySelectorAll("input")].map((i) => i.dataset.shortcut),
  ).toEqual(["A", "B", "C"])
  dispose()
  host.remove()
})
