import { CodeBlock } from "~/registry/agent/code-block"
import { highlight } from "~/registry/lib/highlight"
export default function Example() {
  return (
    <CodeBlock
      lang="ts"
      highlight={highlight}
      code="export const answer = 42"
    />
  )
}
