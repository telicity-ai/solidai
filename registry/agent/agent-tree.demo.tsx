// Example data
import { AgentTree } from "~/registry/agent/agent-tree"
export default function Example() {
  return (
    <AgentTree
      run={{
        id: "lead",
        title: "Lead",
        state: "running",
        runs: [
          { id: "logs", title: "Log analyst", state: "done" },
          { id: "fix", title: "Fixer", state: "waiting" },
          { id: "test", title: "Tester", state: "running" },
        ],
      }}
    />
  )
}
