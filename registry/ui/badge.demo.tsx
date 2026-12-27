import { Badge } from "~/registry/ui/badge"

export default function Example() {
  return (
    <div class="flex gap-2">
      <Badge>Done</Badge>
      <Badge variant="waiting">Waiting</Badge>
      <Badge variant="failed">Failed</Badge>
    </div>
  )
}
