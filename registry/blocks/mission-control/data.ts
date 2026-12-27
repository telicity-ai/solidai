import type { Question, Run, Span, StepState } from "@solidual/core"
import type { RequestCardData } from "~/registry/blocks/block-frame"

export type MissionRequest = {
  id: string
  createdAt: number
  state: StepState
} & (
  | ({ type: "approval" } & RequestCardData)
  | {
      type: "question"
      questions: Question[]
      answers?: Record<string, string[]>
    }
)
export interface MissionRun extends Run {
  runs?: MissionRun[]
  spans: Span[]
  requests?: MissionRequest[]
  events?: { id: string; title: string; at: number }[]
}
export interface Mission {
  title: string
  run: MissionRun
  now?: number
}

// Example data
export function createExampleMission(): Mission {
  return {
    title: "Payment fix",
    now: 240000,
    run: {
      id: "lead",
      title: "Lead",
      events: [],
      state: "running",
      cost: 0.42,
      startedAt: 0,
      spans: [
        {
          id: "plan",
          title: "Plan",
          state: "done",
          startedAt: 0,
          endedAt: 28000,
        },
        { id: "review", title: "Review", state: "running", startedAt: 211000 },
      ],
      runs: [
        {
          id: "logs",
          title: "Log analyst",
          state: "done",
          cost: 0.41,
          spans: [
            {
              id: "read",
              title: "Read logs",
              state: "done",
              startedAt: 29000,
              endedAt: 86000,
            },
          ],
          events: [
            {
              id: "found",
              at: 86000,
              title: "Found the same event 40ms apart",
            },
          ],
        },
        {
          id: "fix",
          title: "Fixer",
          state: "waiting",
          cost: 0.72,
          spans: [
            {
              id: "edit",
              title: "Add claim.ts",
              state: "done",
              startedAt: 87000,
              endedAt: 158000,
            },
            {
              id: "migration",
              title: "Migration",
              state: "waiting",
              startedAt: 159000,
            },
          ],
          requests: [
            {
              type: "approval",
              createdAt: 159000,
              id: "migration",
              title: "Run the migration on staging?",
              state: "waiting",
              command: "pnpm db:migrate --env staging",
              note: "Adds one table",
            },
          ],
          events: [
            { id: "add", at: 158000, title: "Added claim.ts" },
            { id: "ask", at: 159000, title: "Asked to run the migration" },
          ],
        },
        {
          id: "test",
          title: "Tester",
          state: "waiting",
          cost: 0.29,
          spans: [
            {
              id: "tests",
              title: "Retry tests",
              state: "failed",
              startedAt: 120000,
              endedAt: 157000,
            },
            {
              id: "retry",
              title: "Retry test",
              state: "waiting",
              startedAt: 168000,
            },
          ],
          requests: [
            {
              type: "question",
              createdAt: 168000,
              id: "retry",
              state: "waiting",
              questions: [
                {
                  id: "retry",
                  title: "Skip the failing retry test?",
                  options: [
                    { value: "fix", label: "Fix it instead" },
                    { value: "skip", label: "Skip" },
                  ],
                },
              ],
            },
          ],
          events: [
            { id: "ask", at: 168000, title: "Asked about the failing test" },
          ],
        },
      ],
    },
  }
}
export const exampleMission = createExampleMission()
