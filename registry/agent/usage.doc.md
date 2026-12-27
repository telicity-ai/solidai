Tokens and cost against a budget

```tsx
// Example data
import { Usage } from "~/components/agent/usage"
export default function Example() {
  return (
    <Usage
      cost={1.84}
      budget={5}
      usage={{ input: 112000, output: 4100, cached: 80000, reasoning: 1200 }}
    />
  )
}
```

## Parts

Usage

## Props

| Name   | Type                       | Default    | Description                                                             |
| ------ | -------------------------- | ---------- | ----------------------------------------------------------------------- |
| cost   | `number`                   | unknown    | Amount spent                                                            |
| budget | `number`                   | —          | Spending limit in the same units                                        |
| usage  | `TokenUsage`               | —          | Cached tokens are part of input and reasoning tokens are part of output |
| format | `(cost: number) => string` | formatCost | Format every amount, including the excess                               |
| class  | `string`                   | —          | Additional classes                                                      |

## Accessibility

A named meter reports the amount spent and the limit when both are known. Overruns include the excess in words.
