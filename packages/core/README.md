# @solidai/core

Shared TypeScript types and pure helpers for agent runs, step states, approvals and usage.

```sh
npm install @solidai/core
```

This package has no runtime dependencies.

```ts
import { summarize, type StepState } from "@solidai/core"

const states: StepState[] = ["done", "waiting"]
export const state = summarize(states)
```

Times are epoch milliseconds. Costs are US dollars. A request records a decision. Your server must enforce it before running the tool. This package has no stream or transport to benchmark.

Minor releases may break APIs during 0.x.
