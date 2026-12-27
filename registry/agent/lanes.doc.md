Who worked when

```tsx
// Example data
import { Lanes } from "~/components/agent/lanes"
export default function Example() {
  return (
    <Lanes
      now={100000}
      lanes={[
        {
          id: "fix",
          title: "Fixer",
          spans: [
            {
              id: "edit",
              title: "Edit handler",
              state: "done",
              startedAt: 0,
              endedAt: 44000,
            },
            {
              id: "approve",
              title: "Approve patch",
              state: "waiting",
              startedAt: 46000,
            },
          ],
        },
        {
          id: "test",
          title: "Tester",
          spans: [
            {
              id: "setup",
              title: "Set up",
              state: "done",
              startedAt: 24000,
              endedAt: 54000,
            },
            {
              id: "run",
              title: "Run tests",
              state: "running",
              startedAt: 56000,
            },
          ],
        },
      ]}
    />
  )
}
```

## Parts

Lanes

## Props

| Name   | Type                                             | Default    | Description                                                     |
| ------ | ------------------------------------------------ | ---------- | --------------------------------------------------------------- |
| lanes  | `Lane[]` | required   | One track per agent. Use unique span ids within each track      |
| now    | `number`                                         | live clock | Current time in milliseconds. Supply it for relative timestamps |
| labels | `Partial<Record<StepState, string>>`             | English    | State labels                                                    |
| class  | `string`                                         | —          | Additional classes                                              |

A Lane has an id, title and spans. Add level (zero-based), state or note to align names, tracks and notes even on narrow screens. Indentation stops at two levels. The table includes the full level, agent state and note.

## Accessibility

A table gives the agent, task, state, relative start and duration. The visual tracks are hidden from assistive technology and have no tab stops.
