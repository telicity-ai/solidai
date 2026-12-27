Switch between related views.

## Example

```tsx
import { Tabs, TabsList, TabsTrigger, TabsContent } from "~/components/ui/tabs"
export default function Example() {
  return (
    <Tabs defaultValue="files">
      <TabsList aria-label="Example changes">
        <TabsTrigger value="files">Files</TabsTrigger>
        <TabsTrigger value="tests">Tests</TabsTrigger>
      </TabsList>
      <TabsContent value="files">Example changes</TabsContent>
      <TabsContent value="tests">Example results</TabsContent>
    </Tabs>
  )
}
```

## Parts

- `Tabs`
- `TabsList`
- `TabsTrigger`
- `TabsContent`

## Props

| Name           | Type                      | Default   | Description                                                   |
| -------------- | ------------------------- | --------- | ------------------------------------------------------------- |
| `value`        | `string`                  | —         | Match a trigger to a panel and control selection on the root. |
| `defaultValue` | `string`                  | First tab | Initial selection.                                            |
| `onChange`     | `(value: string) => void` | —         | Receive the selected value.                                   |
| `class`        | `string`                  | —         | Merge classes on each DOM part.                               |

## Accessibility

Use arrow keys to move between tabs. Give the list an accessible name.
