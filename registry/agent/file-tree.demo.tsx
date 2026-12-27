// Example data
import { FileTree } from "~/registry/agent/file-tree"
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
