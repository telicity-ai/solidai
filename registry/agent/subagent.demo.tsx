import { Subagent } from "~/registry/agent/subagent"
export default function Example() {
  return (
    <Subagent
      step={{
        id: "docs",
        kind: "subagent",
        title: "Researcher is reading docs",
        state: "running",
        steps: [
          {
            id: "access",
            kind: "tool",
            title: "Waiting for access",
            state: "waiting",
          },
        ],
      }}
    />
  )
}
