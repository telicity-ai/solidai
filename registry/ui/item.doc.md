Group a title with supporting information.

```tsx
;<Item>
  <ItemMedia>
    <Icon icon={File} />
  </ItemMedia>
  <ItemContent>
    <ItemTitle>Notes.md</ItemTitle>
    <ItemDescription>Sample file</ItemDescription>
  </ItemContent>
  <ItemActions>
    <Button variant="outline">Open</Button>
  </ItemActions>
</Item>
```

Compose children and pass native attributes to each part.

Parts include Item, ItemGroup, ItemMedia, ItemContent, ItemTitle, ItemDescription, ItemActions, ItemHeader, ItemFooter, ItemSeparator.

Accessibility — Use a real button or link for actions.
