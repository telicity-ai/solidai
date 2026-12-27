// Example data
import { AgentInbox } from "~/registry/agent/agent-inbox"
export default function Example() {
  return (
    <AgentInbox
      runs={[
        { id: "payment", title: "Payment fix", state: "waiting" },
        { id: "search", title: "Search speed", state: "running" },
        { id: "deps", title: "Dependency update", state: "done" },
      ]}
    />
  )
}
