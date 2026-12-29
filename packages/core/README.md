# @solidh/core

Shared TypeScript types and pure helpers for agent runs, step states, approvals and usage.

The @solidh packages are unpublished. Follow the [local registry setup](https://handlecusion.github.io/solidh/docs/#ai-sdk-manual-setup) and copy the printed registry line into your project's `.npmrc` before running this command.

```sh
npm install @solidh/core
```

This package has no runtime dependencies.

```ts
import { summarize, type StepState } from "@solidh/core"

const states: StepState[] = ["done", "waiting"]
export const state = summarize(states)
```

Times are epoch milliseconds. Costs are US dollars. A request records a decision. Your server must enforce it before running the tool. This package has no stream or transport to benchmark.

Minor releases may break APIs during 0.x.
