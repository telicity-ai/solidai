import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/registry/ui/tabs"
export default function Example() {
  return (
    <Tabs defaultValue="files">
      <TabsList aria-label="Example changes">
        <TabsTrigger value="files">Files</TabsTrigger>
        <TabsTrigger value="tests">Tests</TabsTrigger>
      </TabsList>
      <TabsContent value="files">Example changes</TabsContent>
      <TabsContent value="tests">Example results</TabsContent>
    </Tabs>
  )
}
