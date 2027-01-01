# @solidai/core

Shared TypeScript types and pure helpers for agent runs, step states, approvals and usage.

The @solidai packages are unpublished. Follow the [local registry setup](https://telicity-ai.github.io/solidai/docs/#ai-sdk-manual-setup) and copy the printed registry line into your project's `.npmrc` before running this command.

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
