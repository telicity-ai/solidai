# @solidai/ag-ui

An AG-UI 1.0 adapter that folds agent events into solidai steps, messages and approvals.

The @solidai packages are unpublished.

```ts
import { createView } from "@solidai/ag-ui"

const view = createView()
for (const event of events) view.apply(event)
const { run, steps, messages } = view.snapshot()
```

Approvals arrive as a `RUN_FINISHED` interrupt outcome. The waiting step carries `request.id`; answer it and send the returned entry as `resume` on the next `RunAgentInput`.

`resume` is an array that must cover every open interrupt of the run. `respond()` returns one entry, so collect them and send the run only when none is left.

```ts
import type { ResumeEntry } from "@solidai/ag-ui"

const resume: ResumeEntry[] = []

// Call this for each answer.
function answer(id: string, approved: boolean) {
  const entry = view.respond(id, approved)
  if (!entry) return
  resume.push(entry)
  sendWhenReady()
}

// Also call this after applying RUN_FINISHED: an answer can arrive before it.
function sendWhenReady() {
  if (resume.length && view.snapshot().run?.state === "queued")
    send({ resume: resume.splice(0) })
}
```

`send` is your own transport. Each of `snapshot().interrupts` may carry `responseSchema` (the answer needs more than yes or no) and `expiresAt`. `respond()` checks neither.

## Limitations

- `STATE_DELTA` is ignored. `state` changes only on `STATE_SNAPSHOT`, so it is stale after a delta.
- `MESSAGES_SNAPSHOT` updates `messages` only. Steps are not rebuilt from the tool calls in it.
- A subagent's steps are nested in its `subagent:<subagentRunId>` step. Its text is not kept.

`CUSTOM` events are not rendered. Pass `onCustom` to receive them. Transport (SSE parsing, sending `RunAgentInput`) and the Solid binding are not part of this package yet.
