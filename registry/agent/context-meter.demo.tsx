import { ContextMeter } from "~/registry/agent/context-meter"
export default function Example() {
  return (
    <ContextMeter
      usage={{
        limit: 200000,
        segments: [
          { id: "system", label: "System", tokens: 18000 },
          { id: "tools", label: "Tools", tokens: 36000 },
          { id: "chat", label: "Messages", tokens: 70000 },
        ],
      }}
    />
  )
}
