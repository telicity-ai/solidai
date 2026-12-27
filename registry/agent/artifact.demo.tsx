// Example data
import { Artifact } from "~/registry/agent/artifact"
export default function Example() {
  return (
    <Artifact
      title="Incident report"
      versions={[
        { id: "2", label: "Version 2" },
        { id: "3", label: "Version 3" },
      ]}
    >
      {(version) => (
        <p>
          {version === "3"
            ? "Some payments went through twice. We refunded the duplicate charges."
            : "Some payments went through twice."}
        </p>
      )}
    </Artifact>
  )
}
