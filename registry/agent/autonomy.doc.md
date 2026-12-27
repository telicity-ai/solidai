How far it can go alone

```tsx
// Example data

import { createSignal } from "solid-js"
import { Autonomy } from "~/components/agent/autonomy"
export default function Example() {
  const [value, set] = createSignal("edit")
  return (
    <Autonomy
      value={value()}
      levels={[
        { value: "ask", label: "Ask", description: "Approve every change" },
        {
          value: "edit",
          label: "Edit freely",
          description: "Commands still need approval",
        },
        {
          value: "full",
          label: "Full access",
          description: "Commands can run without approval",
          confirm: true,
        },
      ]}
      onValueChange={(v) => {
        set(v)
      }}
    />
  )
}
```

## Parts

`Autonomy`. SegmentedControl displays the available levels.

## Props

| Name            | Description                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------------- |
| `levels`        | Value, label, description and optional confirm for each level.                                 |
| `value`         | Current server setting.                                                                        |
| `onValueChange` | Request a new value. Enforce permissions on the server. This control only displays the policy. |

## Accessibility

Arrow keys request a change. Levels marked confirm require an explicit confirmation.
