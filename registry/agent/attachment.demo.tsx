import { createSignal } from "solid-js"
import { Attachment } from "~/registry/agent/attachment"
export default function Example() {
  const [ready, set] = createSignal(false)
  return (
    <Attachment
      attachment={{
        id: "file",
        name: "example-report.pdf",
        size: 2048,
        state: ready() ? "ready" : "failed",
        error: "Connection lost",
      }}
      onRetry={() => {
        set(true)
      }}
    />
  )
}
