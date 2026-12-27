import { Button } from "~/registry/ui/button"

export default function Example() {
  return (
    <div class="flex flex-wrap gap-2">
      <Button>Approve</Button>
      <Button variant="outline">Deny</Button>
      <Button variant="soft">Undo</Button>
      <Button variant="ghost">Restart</Button>
    </div>
  )
}
