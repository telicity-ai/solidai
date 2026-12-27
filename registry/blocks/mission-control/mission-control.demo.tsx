// Example data
import { isSettled } from "@solidual/core"
import { createSignal } from "solid-js"
import {
  createExampleMission,
  type MissionRun,
} from "~/registry/blocks/mission-control/data"
import { MissionControl } from "~/registry/blocks/mission-control/mission-control"
export default function Example() {
  const [mission, update] = createSignal(createExampleMission())
  return (
    <MissionControl
      example
      aria-label="Example mission control"
      mission={mission()}
      onAction={(action) =>
        void update((current) => {
          const draft = structuredClone(current)
          const at = (draft.now ?? 0) + 1000
          draft.now = at
          function visit(run: MissionRun) {
            run.runs?.forEach(visit)
            if (action.type === "stop") {
              if (isSettled(run.state)) return
              run.state = "stopped"
              run.endedAt = at
              for (const span of run.spans)
                if (!isSettled(span.state)) {
                  span.state = "stopped"
                  span.endedAt = at
                }
              for (const request of run.requests ?? [])
                if (request.state === "waiting") request.state = "stopped"
              if (run.id === action.runId)
                run.events?.push({
                  id: "stop",
                  title: "Stopped all agents",
                  at,
                })
              return
            }
            if (run.id !== action.runId) return
            const item = run.requests?.find((r) => r.id === action.requestId)
            if (!item) return
            let title = ""
            if (item.type === "approval" && action.type === "respond") {
              item.answer = action.approved ? "approved" : "denied"
              title = action.approved
                ? "Approved the migration"
                : "Denied the migration"
            } else if (item.type === "question" && action.type === "answer") {
              item.answers = action.answers
              title =
                action.answers.retry?.[0] === "fix"
                  ? "Chose to fix the test"
                  : "Chose to skip the test"
            }
            item.state =
              item.type === "approval" && item.answer === "denied"
                ? "stopped"
                : "done"
            run.state = "running"
            const span = run.spans.find((s) => s.id === item.id)
            if (span) {
              // Orange means "your turn", so an answered wait is done.
              span.state = "done"
              span.endedAt = at
              run.spans.push({
                id: `${item.id}-next`,
                state: "running",
                title: "Continuing",
                startedAt: at,
              })
            }
            run.events?.push({ id: item.id, title, at })
          }
          visit(draft.run)
          return draft
        })
      }
    />
  )
}
