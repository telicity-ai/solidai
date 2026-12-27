Files it made or changed

```tsx
// Example data
import { FileTree } from "~/components/agent/file-tree"
export default function Example() {
  return (
    <FileTree
      files={[
        {
          path: "src/lib/webhook.ts",
          status: "modified",
          added: 18,
          removed: 4,
        },
        { path: "src/lib/claim.ts", status: "added", added: 9, removed: 0 },
        { path: "src/lib/legacy.ts", status: "deleted", added: 0, removed: 12 },
      ]}
    />
  )
}
```

## Parts

FileTree

## Props

| Name          | Type                                            | Default                      | Description                                                            |
| ------------- | ----------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------- |
| files         | `readonly FileChange[]`                         | required                     | Paths with either separator. The last entry for a normalized path wins |
| labels        | `Partial<Record<FileChange["status"], string>>` | English                      | State labels                                                           |
| class         | `string`                                        | —                            | Additional classes                                                     |
| value         | `string`                                        | —                            | Selected original file path                                            |
| defaultValue  | `string`                                        | —                            | Initial selection                                                      |
| onValueChange | `(value: string) => void \| Promise<void>`      | —                            | Called on activation                                                   |
| errorLabel    | `string`                                        | Could not select. Try again. | Selection failure                                                      |

## Accessibility

Folders come first and sort by code unit. A folder with only one child folder shares its label. Deleted files keep a text label and renamed files show both paths. The full path is in the row title. Line counts follow the state. A modified file shows only its counts, and screen readers still hear the state.

Tab enters once. Up and Down move through visible rows. Left closes or visits the parent, Right opens or visits the first child. Home and End jump to the edges. Type a prefix to find a name or press * to expand siblings. Enter or Space activates the row. Closing a branch preserves selection.
