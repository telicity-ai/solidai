The page it just built, running

```tsx
// Example data. Serve checkout-example.html from your app.
import { WebPreview } from "~/components/agent/web-preview"
export function Example(props: { origin: string }) {
  return (
    <WebPreview
      title="Example checkout"
      url={new URL("/checkout-example.html", props.origin).href}
    />
  )
}
```

## Parts

`WebPreview`.

## Props

| Name         | Description                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `url`        | Absolute HTTP or HTTPS URL without credentials. The address reflects this prop, including after navigation inside the frame. |
| `title`      | Accessible frame name.                                                                                                       |
| `sandbox`    | Defaults to allow-scripts allow-forms. An empty string applies all restrictions.                                             |
| `onNavigate` | Enable editing. Enter requests a URL. Update url to accept or reject the promise to allow retry.                             |
| `onReload`   | Called when replacing the frame.                                                                                             |
| `onClose`    | Show Close and handle its activation.                                                                                        |

## Accessibility

The frame has a title and sends no referrer. The address uses the ASCII hostname. Open in new tab leaves the sandbox. Cross-origin navigation and load failures cannot be reliably detected.

With both allow-scripts and allow-same-origin, the frame waits for a browser origin check. Serve it from a separate trusted origin. Redirects and later navigation back to the app origin cannot be blocked by this check and may defeat isolation. Keep the default sandbox for untrusted content.
