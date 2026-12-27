import { createSignal } from "solid-js"
import { Command } from "~/registry/ui/command"
export default function Example() {
  const [value, set] = createSignal("")
  return (
    <Command
      options={[
        { id: "open", name: "Open example" },
        { id: "save", name: "Save example" },
      ]}
      value={value()}
      onSelect={set}
    />
  )
}
