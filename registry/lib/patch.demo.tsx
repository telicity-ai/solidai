// Example data

import { parsePatch } from "~/registry/lib/patch"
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
