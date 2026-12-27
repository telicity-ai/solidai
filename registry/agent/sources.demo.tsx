import { Sources } from "~/registry/agent/sources"
export default function Example() {
  return (
    <Sources
      sources={[
        {
          id: "guide",
          title: "Solid documentation",
          url: "https://docs.solidjs.com",
        },
        { id: "file", title: "Example notes", kind: "file" },
      ]}
    />
  )
}
