// Example data

import { SegmentedControl } from "~/registry/ui/segmented-control"
export default function Example() {
  return (
    <SegmentedControl
      aria-label="View"
      defaultValue="list"
      options={[
        { value: "list", label: "List" },
        { value: "grid", label: "Grid" },
      ]}
    />
  )
}
