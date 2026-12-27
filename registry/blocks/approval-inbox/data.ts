import type { FileChange, Step } from "@solidual/core"
import type { RequestCardData } from "~/registry/blocks/block-frame"

export interface InboxRequest extends RequestCardData {
  runId: string
  reason: string
  file?: FileChange
  steps: Step[]
  history: Step[]
}
// Example data
export function createExampleRequests(): InboxRequest[] {
  return [
    {
      runId: "payment",
      id: "migration",
      title: "Run the migration on staging?",
      command: "pnpm db:migrate --env staging",
      note: "Adds one table",
      state: "waiting",
      reason:
        "The new claim check stores each event ID in a table that doesn’t exist yet.",
      file: {
        path: "webhook.ts",
        status: "modified",
        added: 1,
        removed: 1,
        hunks: [
          {
            id: "guard",
            lines: [
              { type: "context", text: "const id = event.id" },
              { type: "removed", text: "if (seen.has(id)) return" },
              { type: "added", text: "if (!await claim(id)) return" },
            ],
          },
        ],
      },
      steps: [
        { id: "find", kind: "tool", state: "done", title: "Found the cause" },
        { id: "add", kind: "tool", state: "done", title: "Added claim.ts" },
      ],
      history: [
        {
          id: "prod",
          kind: "approval",
          state: "stopped",
          title: "Denied on production",
        },
      ],
    },
    {
      runId: "payment",
      id: "test",
      title: "Skip the retry test?",
      command: "pnpm test --exclude retry.test.ts",
      state: "waiting",
      reason: "The retry test needs the new staging table.",
      steps: [],
      history: [],
    },
    {
      runId: "guide",
      id: "docs",
      title: "Publish the guide?",
      command: "pnpm docs:publish",
      state: "waiting",
      reason: "The guide now explains how to handle duplicate events.",
      steps: [
        { id: "read", kind: "tool", state: "done", title: "Checked links" },
      ],
      history: [],
    },
  ]
}
export const exampleRequests = createExampleRequests()
