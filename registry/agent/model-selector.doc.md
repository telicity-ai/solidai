Pick a model and effort

## Example

```tsx
import { createSignal } from "solid-js"
import { ModelSelector } from "~/components/agent/model-selector"
export default function Example() {
  const [model, setModel] = createSignal("small")
  const [effort, setEffort] = createSignal("medium")
  return (
    <ModelSelector
      models={[
        { id: "small", name: "Example small", hint: "Fastest" },
        { id: "large", name: "Example large", hint: "Slower" },
      ]}
      value={model()}
      onValueChange={(id) => {
        setModel(id)
      }}
      effort={effort()}
      onEffortChange={(id) => {
        setEffort(id)
      }}
    />
  )
}
```

## Parts

- `ModelSelector`

## Props

| Name             | Type                                    | Default           | Description                                           |
| ---------------- | --------------------------------------- | ----------------- | ----------------------------------------------------- |
| `models`         | `ModelOption[]`                         | Required          | Supply ids, names, optional hints and disabled flags. |
| `value`          | `string`                                | Required          | Selected model id.                                    |
| `onValueChange`  | `(id: string) => void or Promise<void>` | Required          | Commit the model choice.                              |
| `effort`         | `string`                                | —                 | Selected effort id.                                   |
| `efforts`        | `ModelOption[]`                         | low, medium, high | Customize effort choices.                             |
| `onEffortChange` | `(id: string) => void or Promise<void>` | —                 | Enable effort selection.                              |
| `labels`         | `Partial<Record<string, string>>`       | English           | Override model, effort, search, empty and error.      |
| `class`          | `string`                                | —                 | Merge classes on each DOM part.                       |

## Accessibility

Use arrows and Enter in the menu. With more than eight models, search in a dialog. Escape returns focus to the trigger. Disabled options cannot be chosen.
