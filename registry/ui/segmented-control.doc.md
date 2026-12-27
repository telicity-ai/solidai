Choose one option from a short list.

```tsx
// Example data

import { SegmentedControl } from "~/components/ui/segmented-control"
export default function Example() {
  return (
    <SegmentedControl
      aria-label="View"
      defaultValue="list"
      options={[
        { value: "list", label: "List" },
        { value: "grid", label: "Grid" },
      ]}
    />
  )
}
```

## Parts

`SegmentedControl`.

## Props

| Name            | Description                               |
| --------------- | ----------------------------------------- |
| `options`       | Value, label and optional disabled flag.  |
| `value`         | Controlled selection.                     |
| `defaultValue`  | Initial uncontrolled selection.           |
| `onValueChange` | Optional action with the requested value. |
| `disabled`      | Disable the group.                        |

## Accessibility

Name the radio group with aria-label. Arrows wrap and skip disabled options. Home and End reach the edges.
