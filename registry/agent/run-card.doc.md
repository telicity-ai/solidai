One run at a glance

```tsx
// Example data
import { createSignal, onSettled } from "solid-js"
import { RunCard } from "~/components/agent/run-card"
export default function Example() {
  const [start, setStart] = createSignal<number>()
  onSettled(() => {
    setStart(Date.now() - 252000)
  })
  return (
    <RunCard
      run={{
        id: "search",
        title: "Search speed",
        state: "running",
        detail: "Benchmarks",
        startedAt: start(),
        cost: 0.38,
      }}
    />
  )
}
```

## Parts

RunCard

## Props

| Name    | Type                                 | Default  | Description                                |
| ------- | ------------------------------------ | -------- | ------------------------------------------ |
| run     | `Run`                                | required | Cost in USD and timestamps in milliseconds |
| actions | `Element`                            | —        | Controls below the activity                |
| labels  | `Partial<Record<StepState, string>>` | English  | State labels                               |
| class   | `string`                             | —        | Additional classes                         |

## Accessibility

The state appears in words. Elapsed time updates silently. Missing times and prices stay blank. Positive prices under one cent read <$0.01.
