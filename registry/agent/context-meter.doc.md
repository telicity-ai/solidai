What fills the context window

```tsx
// Example data
import { ContextMeter } from "~/components/agent/context-meter"
export default function Example() {
  return (
    <ContextMeter
      usage={{
        limit: 200000,
        segments: [
          { id: "system", label: "System", tokens: 18000 },
          { id: "tools", label: "Tools", tokens: 36000 },
          { id: "chat", label: "Messages", tokens: 70000 },
        ],
      }}
    />
  )
}
```

## Parts

ContextMeter shows a label, count and segmented bar. Compact mode shows a read-only ring.

## Props

| Name            | Type                               | Default     | Description                                                       |
| --------------- | ---------------------------------- | ----------- | ----------------------------------------------------------------- |
| usage           | `ContextUsage & { used?: number }` | required    | Capacity and segments. An explicit used count overrides their sum |
| compact         | `boolean`                          | false       | Show the ring                                                     |
| label           | `string`                           | Context     | Meter name                                                        |
| almostFullLabel | `string`                           | Almost full | Warning above 90%                                                 |
| class           | `string`                           | —           | Additional classes                                                |

## Accessibility

The meter reads out counts and segment names. Negative and nonfinite counts become zero. With no capacity the track stays empty. Over capacity the track stays full and the text reports actual usage. Segments divide the fill proportionally.
