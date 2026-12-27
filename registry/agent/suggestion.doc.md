A next step, one tap away

## Example

```tsx
import { createSignal } from "solid-js"
import { Suggestion } from "~/components/agent/suggestion"
export default function Example() {
  const [choice, set] = createSignal("")
  return (
    <>
      <Suggestion
        suggestions={["Review changes", "Run tests"]}
        onSelect={(text) => {
          set(text)
        }}
      />
      <output>{choice()}</output>
    </>
  )
}
```

## Parts

- `Suggestion`

## Props

| Name          | Type                                      | Default                     | Description                             |
| ------------- | ----------------------------------------- | --------------------------- | --------------------------------------- |
| `suggestions` | `string[]`                                | Required                    | Supply button labels.                   |
| `onSelect`    | `(text: string) => void or Promise<void>` | Required                    | Fill a draft or send the selected text. |
| `scroll`      | `boolean`                                 | false                       | Keep one scrollable row.                |
| `errorLabel`  | `string`                                  | Could not apply. Try again. | Announce a failed action.               |
| `class`       | `string`                                  | —                           | Merge classes on each DOM part.         |

## Accessibility

Tab to each suggestion and press Space or Enter. The single-row strip is keyboard scrollable.
