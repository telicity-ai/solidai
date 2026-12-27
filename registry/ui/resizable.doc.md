Adjust the space between panels.

## Example

```tsx
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "~/components/ui/resizable"
export default function Example() {
  return (
    <ResizablePanelGroup class="h-24 text-sm">
      <ResizablePanel minSize={0.2}>Files</ResizablePanel>
      <ResizableHandle aria-label="Resize files" />
      <ResizablePanel class="pl-4" minSize={0.2}>
        Preview
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}
```

## Parts

- `ResizablePanelGroup`
- `ResizablePanel`
- `ResizableHandle`

## Props

| Name          | Type                         | Default    | Description                              |
| ------------- | ---------------------------- | ---------- | ---------------------------------------- |
| `orientation` | `"horizontal" or "vertical"` | horizontal | Direction of the group.                  |
| `minSize`     | `number`                     | 0          | Minimum fraction of the group per panel. |
| `class`       | `string`                     | —          | Merge classes on each DOM part.          |

## Accessibility

Focus the separator and use arrow keys to resize. Label each handle.
