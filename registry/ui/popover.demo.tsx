import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "~/registry/ui/popover"
export default function Example() {
  return (
    <Popover>
      <PopoverTrigger>View details</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Example run</PopoverTitle>
        <PopoverDescription>
          Review changes in the working tree.
        </PopoverDescription>
        <PopoverClose>Close</PopoverClose>
      </PopoverContent>
    </Popover>
  )
}
