// Example data
import type { Run } from "@solidual/core"
import { Recap } from "~/registry/agent/recap"
export default function Example() {
  const runs: Run[] = [
    "waiting",
    "waiting",
    "failed",
    "done",
    "done",
    "done",
    "done",
    "done",
    "done",
  ].map((state, id) => ({
    id: String(id),
    title: "Example run",
    state: state as Run["state"],
  }))
  return <Recap since={0} runs={runs} />
}
