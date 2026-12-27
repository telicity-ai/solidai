# @solidual/core

Shared types and pure helpers for agent UIs. No runtime dependencies.

```ts
import { summarize, type StepState } from "@solidual/core"

const states: StepState[] = ["done", "waiting"]
export const state = summarize(states)
```

Times are epoch milliseconds. Costs are US dollars. A request records a decision. Your server must enforce it before running the tool. This package has no stream or transport to benchmark.

Minor releases may break APIs during 0.x.
