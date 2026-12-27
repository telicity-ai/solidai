import { createSignal } from "solid-js"
import { Tool } from "~/registry/agent/tool"
import { Button } from "~/registry/ui/button"
export default function Example() {
  const [retry, setRetry] = createSignal(false)
  return (
    <Tool
      step={{
        id: "fetch",
        kind: "tool",
        title: retry() ? "Connecting to GitHub" : "GitHub connection failed",
        state: retry() ? "running" : "failed",
        error: retry() ? undefined : "The connection expired.",
        input: { branch: "main" },
      }}
    >
      <Button
        variant="outline"
        disabled={retry()}
        onClick={() => setRetry(true)}
      >
        Reconnect GitHub
      </Button>
    </Tool>
  )
}
