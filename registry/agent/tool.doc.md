Inspect a tool call and its result

```tsx
// Example data
import { Tool } from "~/components/agent/tool"
import { Button } from "~/components/ui/button"
import { createSignal } from "solid-js"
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
```

## Parts

Tool, ToolInput, ToolOutput, ToolError

## Props

| Name         | Type                      | Default   | Description                                                     |
| ------------ | ------------------------- | --------- | --------------------------------------------------------------- |
| step         | `Step`                    | required  | Call with a stateful title and optional input, output and error |
| children     | `Element`                 | —         | Recovery controls                                               |
| value        | `unknown`                 | required  | ToolInput or ToolOutput data                                    |
| showAllLabel | `string`                  | Show all  | Expand a preview beyond 10 KiB                                  |
| open         | `boolean`                 | —         | Controlled disclosure on Tool                                   |
| defaultOpen  | `boolean`                 | automatic | Initial disclosure preference                                   |
| onOpenChange | `(open: boolean) => void` | —         | Reader toggled details                                          |
| class        | `string`                  | —         | Additional classes                                              |

## Accessibility

Describe the error and give recovery buttons specific names. Output is plain text.
