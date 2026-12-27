import type { ContextUsage, Span } from "@solidual/core"
export interface InspectorSpan extends Span {
  spans?: InspectorSpan[]
  error?: string
  context?: ContextUsage
  detail?: string
}
// Example data
export const exampleSpans: InspectorSpan[] = [
  {
    id: "plan",
    title: "Model",
    detail: "Plan the fix",
    state: "done",
    startedAt: 0,
    endedAt: 22000,
    cost: 0.31,
  },
  {
    id: "read",
    title: "Read files",
    state: "done",
    startedAt: 22000,
    endedAt: 26000,
    cost: 0,
  },
  {
    id: "logs",
    title: "Log analyst",
    state: "done",
    startedAt: 26000,
    endedAt: 74000,
    cost: 0.41,
    spans: [
      {
        id: "search",
        title: "Search events",
        state: "done",
        startedAt: 30000,
        endedAt: 61000,
        cost: 0,
      },
    ],
  },
  {
    id: "model",
    title: "Model",
    detail: "Generate the patch",
    state: "done",
    startedAt: 74000,
    endedAt: 127000,
    cost: 0.88,
    usage: { input: 112000, output: 4100 },
  },
  {
    id: "test",
    title: "pnpm test",
    state: "failed",
    startedAt: 127000,
    endedAt: 155000,
    cost: 0,
    error: "Retry test failed. Expected one event, received two.",
  },
]
