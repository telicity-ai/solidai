// Example data
import { flattenTree } from "~/registry/lib/tree"
export default function Example() {
  return (
    <span>
      {flattenTree([{ key: "lead", label: "Lead", data: null }])[0]?.label}
    </span>
  )
}
