// Example data
import { Handoff } from "~/registry/agent/handoff"
export default function Example() {
  return (
    <Handoff
      handoff={{
        from: "Researcher",
        to: "Writer",
        passed: [{ id: "sources", title: "Summary and 8 sources" }],
        omitted: [
          {
            id: "notes",
            title: "Original notes",
            reason: "Contain private comments",
          },
        ],
      }}
    />
  )
}
