// Example data
import { createSignal, onSettled, Show } from "solid-js"
import { WebPreview } from "~/registry/agent/web-preview"
export default function Example() {
  const [url, setUrl] = createSignal("")
  onSettled(() => {
    if (location.origin !== "null")
      setUrl(
        new URL(
          `${import.meta.env.BASE_URL}checkout-example.html`,
          location.origin,
        ).href,
      )
  })
  return (
    <Show when={url()} fallback={<p>Example checkout</p>}>
      <WebPreview title="Example checkout" url={url()} />
    </Show>
  )
}
