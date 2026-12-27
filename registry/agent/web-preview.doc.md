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

| Name       | Type                                     | Default                   | Description                                                                                                         |
| ---------- | ---------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| url        | `string`                                 | required                  | Absolute HTTP or HTTPS URL without credentials. The address shows this prop, also after navigation inside the frame |
| title      | `string`                                 | Web preview               | Accessible frame name                                                                                               |
| sandbox    | `string`                                 | allow-scripts allow-forms | An empty string applies every restriction                                                                           |
| onNavigate | `(url: string) => void \| Promise<void>` | —                         | Makes the address editable. Change `url` to accept, reject to offer a retry                                         |
| onReload   | `() => void`                             | —                         | Called when the frame is replaced                                                                                   |
| onClose    | `() => void`                             | —                         | Shows Close                                                                                                         |
| class      | `string`                                 | —                         | Additional classes                                                                                                  |

## Accessibility

The frame has a title and sends no referrer. The address uses the ASCII hostname. Open in new tab leaves the sandbox. Cross-origin navigation and load failures cannot be reliably detected.

With both allow-scripts and allow-same-origin, the frame waits for a browser origin check. Serve it from a separate trusted origin. Redirects and later navigation back to the app origin cannot be blocked by this check and may defeat isolation. Keep the default sandbox for untrusted content.
