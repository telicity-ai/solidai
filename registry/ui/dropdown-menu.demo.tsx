import { createSignal } from "solid-js"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/registry/ui/dropdown-menu"
export default function Example() {
  const [action, set] = createSignal("")
  return (
    <div class="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => set("Copied")}>
            Copy
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => set("Saved")}>
            Save
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span role="status">{action()}</span>
    </div>
  )
}
