import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "~/registry/ui/resizable"
export default function Example() {
  return (
    <ResizablePanelGroup class="h-24 text-sm">
      <ResizablePanel minSize={0.2}>Files</ResizablePanel>
      <ResizableHandle aria-label="Resize files" />
      <ResizablePanel class="pl-4" minSize={0.2}>
        Preview
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}
