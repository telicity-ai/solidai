# @solidh/ag-ui

An AG-UI 1.0 adapter that folds agent events into solidh steps, messages and approvals.

The @solidh packages are unpublished.

```ts
import { createView } from "@solidh/ag-ui"

const view = createView()
for (const event of events) view.apply(event)
const { run, steps, messages } = view.snapshot()
```

Approvals arrive as a `RUN_FINISHED` interrupt outcome. The waiting step carries `request.id`; answer it and send the returned entry as `resume` on the next `RunAgentInput`.

```ts
const resume = view.respond(step.request.id, true)
```

`CUSTOM` events are not rendered. Pass `onCustom` to receive them. Transport (SSE parsing, sending `RunAgentInput`) and the Solid binding are not part of this package yet.
