Navigate a hierarchy with the keyboard

```tsx
// Example data
import { flattenTree } from "~/lib/tree"
export default function Example() {
  return (
    <span>
      {flattenTree([{ key: "lead", label: "Lead", data: null }])[0]?.label}
    </span>
  )
}
```

## Parts

flattenTree, createTree, createSelection

## Props

| Name  | Type            | Default  | Description                       |
| ----- | --------------- | -------- | --------------------------------- |
| nodes | `TreeNode<T>[]` | required | Give each occurrence a unique key |

## Accessibility

flattenTree returns rows in reading order. createTree supplies keyboard handlers and active descendant ids for a focusable tree. See Agent Tree and File Tree for complete examples.
