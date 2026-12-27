import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "~/registry/ui/input-group"

export default function Example() {
  return (
    <InputGroup aria-label="Sample prompt">
      <InputGroupTextarea aria-label="Prompt" placeholder="Add a message" />
      <InputGroupAddon>
        <InputGroupButton disabled>Send</InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}
