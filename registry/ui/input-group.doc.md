Put controls in one fieldset.

```tsx
;<InputGroup aria-label="Sample prompt">
  <InputGroupTextarea aria-label="Prompt" placeholder="Add a message" />
  <InputGroupAddon>
    <InputGroupButton disabled>Send</InputGroupButton>
  </InputGroupAddon>
</InputGroup>
```

Pass fieldset attributes and compose input and addon children.

Parts include InputGroup, InputGroupAddon, InputGroupText, InputGroupButton, InputGroupInput, InputGroupTextarea.

Accessibility — Label each field and button.
