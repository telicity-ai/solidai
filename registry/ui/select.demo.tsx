import { ChevronDown } from "lucide"
import { Icon } from "~/registry/ui/icon"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemLabel,
  SelectListbox,
  SelectTrigger,
  SelectValue,
} from "~/registry/ui/select"
export default function Example() {
  return (
    <Select<string>
      options={["README.md", "index.ts"]}
      placeholder="Choose a file"
      itemComponent={(o) => (
        <SelectItem item={o.item}>
          <SelectItemLabel>{o.item.rawValue}</SelectItemLabel>
        </SelectItem>
      )}
    >
      <SelectTrigger aria-label="Example file">
        <SelectValue<string>>{(s) => s.selectedOption()}</SelectValue>
        <Icon icon={ChevronDown} />
      </SelectTrigger>
      <SelectContent>
        <SelectListbox />
      </SelectContent>
    </Select>
  )
}
