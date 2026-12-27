A command and its live output

```tsx
// Example data
import { Terminal } from "~/components/agent/terminal"
export default function Example() {
  return (
    <Terminal
      command="pnpm test"
      output={"Checking payment retries…\n"}
      state="running"
      cwd="packages/payments"
    />
  )
}
```

## Parts

Terminal

## Props

| Name         | Type                      | Default             | Description                          |
| ------------ | ------------------------- | ------------------- | ------------------------------------ |
| command      | `string`                  | required            | Shell command                        |
| output       | `string`                  | required            | Full transcript including new output |
| state        | `StepState`               | required            | Command state                        |
| exitCode     | `number`                  | —                   | Shown on failure                     |
| cwd          | `string`                  | —                   | Working directory                    |
| label        | `string`                  | automatic           | State label                          |
| earlierLabel | `string`                  | Show earlier output | Reveal lines before the last 1,000   |
| open         | `boolean`                 | —                   | Controlled disclosure on Terminal    |
| defaultOpen  | `boolean`                 | true                | Initial disclosure preference        |
| onOpenChange | `(open: boolean) => void` | —                   | Reader toggled details               |
| class        | `string`                  | —                   | Additional classes                   |

## Accessibility

The log stays silent while streaming. A status announces the final result. Scroll up to pause following.
