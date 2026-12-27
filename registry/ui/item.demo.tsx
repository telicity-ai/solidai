import { File } from "lucide"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "~/registry/ui/item"
export default function Example() {
  return (
    <Item>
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
  )
}
