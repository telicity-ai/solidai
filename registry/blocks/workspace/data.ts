import type { ContextUsage, FileChange, Run, Step } from "@solidual/core"
import type { RequestCardData } from "~/registry/blocks/block-frame"

export interface Turn {
  id: string
  from: "user" | "assistant"
  text: string
  streaming?: boolean
  activity?: Step[]
  approval?: RequestCardData
}
export interface WorkspaceRun extends Run {
  messages: Turn[]
  plan: Step[]
  files: FileChange[]
  path?: string
  context?: ContextUsage
}

// Example data
export function createExampleRuns(): WorkspaceRun[] {
  return [
    {
      id: "payment",
      title: "Payment fix",
      state: "waiting",
      messages: [
        {
          id: "ask",
          from: "user",
          text: "Some payments go through twice. Find out why and fix it.",
        },
        {
          id: "answer",
          from: "assistant",
          activity: [
            {
              id: "think",
              kind: "reasoning",
              title: "Checked event delivery",
              detail: "A retry can deliver the same event twice.",
              state: "done",
            },
            {
              id: "read",
              kind: "tool",
              title: "Read webhook.ts",
              output: "if (seen.has(id)) return",
              state: "done",
            },
            {
              id: "logs",
              kind: "subagent",
              title: "Log analyst finished",
              state: "done",
              steps: [
                {
                  id: "compare",
                  kind: "tool",
                  state: "done",
                  title: "Found duplicate events",
                },
              ],
            },
          ],
          text: "Each server keeps its own list of seen events. Two copies of the same event can both go through.",
          approval: {
            id: "migration",
            state: "waiting",
            title: "Run the migration on staging?",
            command: "pnpm db:migrate --env staging",
            note: "Adds one table",
          },
        },
      ],
      plan: [
        {
          id: "find",
          kind: "tool",
          title: "Found the duplicate events",
          state: "done",
        },
        {
          id: "claim",
          kind: "tool",
          title: "Added an event claim",
          state: "done",
        },
        {
          id: "migration",
          kind: "approval",
          title: "Run the migration",
          state: "waiting",
        },
      ],
      files: [
        {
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
        {
          path: "claim.ts",
          status: "added",
          added: 1,
          removed: 0,
          hunks: [
            {
              id: "claim",
              lines: [
                { type: "added", text: "export const claim = db.claimEvent" },
              ],
            },
          ],
        },
      ],
      context: {
        limit: 200000,
        segments: [{ id: "messages", label: "Messages", tokens: 124000 }],
      },
    },
    {
      id: "search",
      title: "Search speed",
      state: "running",
      messages: [
        { id: "search", from: "assistant", text: "Checking the query plan." },
      ],
      plan: [
        {
          id: "query",
          kind: "tool",
          title: "Checking indexes",
          state: "running",
        },
      ],
      files: [],
    },
    {
      id: "links",
      title: "Broken links",
      state: "done",
      messages: [
        {
          id: "links",
          from: "assistant",
          text: "Updated the links in the guide.",
        },
      ],
      plan: [],
      files: [],
    },
    {
      id: "deps",
      title: "Dependency update",
      state: "queued",
      messages: [],
      plan: [],
      files: [],
    },
    {
      id: "upload",
      title: "Image upload",
      state: "failed",
      messages: [
        {
          id: "upload",
          from: "assistant",
          text: "The file is too large. Try a smaller image.",
        },
      ],
      plan: [],
      files: [],
    },
  ]
}
export const exampleRuns = createExampleRuns()
