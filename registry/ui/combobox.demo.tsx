import { ChevronDown } from "lucide"
import {
  Combobox,
  ComboboxContent,
  ComboboxControl,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemLabel,
  ComboboxListbox,
  ComboboxTrigger,
} from "~/registry/ui/combobox"
import { Icon } from "~/registry/ui/icon"
export default function Example() {
  return (
    <Combobox<string>
      options={["README.md", "index.ts"]}
      placeholder="Choose a file"
      itemComponent={(o) => (
        <ComboboxItem item={o.item}>
          <ComboboxItemLabel>{o.item.rawValue}</ComboboxItemLabel>
        </ComboboxItem>
      )}
    >
      <ComboboxControl<string>>
        <ComboboxInput aria-label="Example file" />
        <ComboboxTrigger aria-label="Show files">
          <Icon icon={ChevronDown} />
        </ComboboxTrigger>
      </ComboboxControl>
      <ComboboxContent>
        <ComboboxListbox />
      </ComboboxContent>
    </Combobox>
  )
}
