Read file changes from a unified diff.

```tsx
// Example data

import { parsePatch } from "~/lib/patch"
export default function Example() {
  const files = parsePatch(
    "--- a/test.ts\n+++ b/test.ts\n@@ -1 +1 @@\n-old\n+new",
  )
  return (
    <span>
      {files[0]?.path} · +{files[0]?.added} −{files[0]?.removed}
    </span>
  )
}
```

## Parts

`parsePatch`.

## Props

| Name     | Description                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `source` | Unified diff string. Returns FileChange[]. Incomplete hunks are skipped. Binary files have no lines. EOF markers do not count. |

## Accessibility

Pass the result to Diff to announce changes.
