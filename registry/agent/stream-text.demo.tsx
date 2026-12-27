import { StreamText } from "~/registry/agent/stream-text"
export default function Example() {
  return (
    <StreamText
      streaming
      text="The session refresh runs **twice per request**, so the second one"
    />
  )
}
