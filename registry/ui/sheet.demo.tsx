import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "~/registry/ui/sheet"
export default function Example() {
  return (
    <Sheet>
      <SheetTrigger>View details</SheetTrigger>
      <SheetContent>
        <SheetTitle>Example run</SheetTitle>
        <SheetDescription>Review changes in the working tree.</SheetDescription>
        <SheetClose>Close</SheetClose>
      </SheetContent>
    </Sheet>
  )
}
