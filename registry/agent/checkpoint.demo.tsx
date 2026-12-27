// Example data

import { Checkpoint } from "~/registry/agent/checkpoint"
export default function Example() {
  return (
    <Checkpoint
      checkpoint={{ id: "tests", title: "Tests passing", at: 0 }}
      onRestore={() => {}}
    />
  )
}
