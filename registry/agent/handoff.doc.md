What was passed on, what was not

```tsx
// Example data
import { Handoff } from "~/components/agent/handoff"
export default function Example() {
  return (
    <Handoff
      handoff={{
        from: "Researcher",
        to: "Writer",
        passed: [{ id: "sources", title: "Summary and 8 sources" }],
        omitted: [
          {
            id: "notes",
            title: "Original notes",
            reason: "Contain private comments",
          },
        ],
      }}
    />
  )
}
```

## Parts

`Handoff`, `HandoffList`.

## Props

| Name    | Type      | Default  | Description                                                              |
| ------- | --------- | -------- | ------------------------------------------------------------------------ |
| handoff | `Handoff` | required | Sender, recipient, passed items, and omitted items with optional reasons |
| class   | `string`  | —        | Additional classes                                                       |

## Accessibility

The arrow reads “handed off to”. Both lists are named and stay visible, including empty lists.
