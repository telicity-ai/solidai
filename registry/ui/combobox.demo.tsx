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
        <ComboboxTrigger aria-label="Show files">⌄</ComboboxTrigger>
      </ComboboxControl>
      <ComboboxContent>
        <ComboboxListbox />
      </ComboboxContent>
    </Combobox>
  )
}
