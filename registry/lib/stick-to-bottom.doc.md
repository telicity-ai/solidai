Follow output until the reader scrolls up

```tsx
// Example data
import { stickToBottom } from "~/lib/stick-to-bottom"
import { onSettled } from "solid-js"
export default function Example() {
  let view!: HTMLDivElement
  onSettled(() => stickToBottom(view))
  return (
    <div ref={view} class="max-h-48 overflow-auto">
      <div>Example output</div>
    </div>
  )
}
```

## Parts

stickToBottom

## Props

| Name | Type          | Default  | Description                                       |
| ---- | ------------- | -------- | ------------------------------------------------- |
| view | `HTMLElement` | required | Scrollable viewport with a single content wrapper |

## Accessibility

Return the cleanup function from onSettled. Let keyboard users scroll the viewport.
