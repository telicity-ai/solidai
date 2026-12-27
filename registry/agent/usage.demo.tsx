// Example data
import { Usage } from "~/registry/agent/usage"
export default function Example() {
  return (
    <Usage
      cost={1.84}
      budget={5}
      usage={{ input: 112000, output: 4100, cached: 80000, reasoning: 1200 }}
    />
  )
}
