// biome-ignore-all lint/a11y/noNoninteractiveTabindex: Both regions scroll independently.
import type { ComponentProps } from "@solidjs/web"
import { formatCost, formatDuration, isSettled } from "@solidual/core"
import { createMemo, createSignal, For, omit, Show } from "solid-js"
import { Lanes } from "~/registry/agent/lanes"
import { Question } from "~/registry/agent/question"
import { RequestCard } from "~/registry/blocks/block-frame"
import {
  heading,
  panel,
  SplitFrame,
  totalCost,
} from "~/registry/blocks/split-frame"
import { createNow } from "~/registry/lib/now"
import { Button } from "~/registry/ui/button"
import { exampleMission, type Mission, type MissionRun } from "./data"

export type MissionAction = { runId: string } & (
  | { type: "respond"; requestId: string; approved: boolean }
  | { type: "answer"; requestId: string; answers: Record<string, string[]> }
  | { type: "stop" }
)
export type MissionControlProps = Omit<ComponentProps<"div">, "children"> & {
  mission?: Mission | null
  example?: boolean
  onAction: (action: MissionAction) => void | Promise<void>
}
function flatten(
  run: MissionRun,
  level = 0,
): { run: MissionRun; level: number }[] {
  return [
    { run, level },
    ...(run.runs?.flatMap((r) => flatten(r, level + 1)) ?? []),
  ]
}
export function MissionControl(p: MissionControlProps) {
  const mission = () => (p.mission === undefined ? exampleMission : p.mission)
  return (
    <SplitFrame
      data-slot="mission-control"
      {...omit(p, "mission", "example", "onAction")}
    >
      <For
        each={[mission()].filter((m): m is Mission => !!m)}
        keyed={(m) => m.run.id}
        fallback={<p class={panel}>No mission yet.</p>}
      >
        {(m) => (
          <Dashboard
            mission={m()}
            example={p.example || p.mission === undefined}
            onAction={(a) => p.onAction(a)}
          />
        )}
      </For>
    </SplitFrame>
  )
}
function Dashboard(p: {
  mission: Mission
  example: boolean
  onAction: MissionControlProps["onAction"]
}) {
  const rows = createMemo(() => flatten(p.mission.run))
  const requests = createMemo(() =>
    rows()
      .flatMap(({ run }) => run.requests?.map((item) => ({ run, item })) ?? [])
      .sort((a, b) => a.item.createdAt - b.item.createdAt),
  )
  const waiting = createMemo(
    () => requests().filter((r) => r.item.state === "waiting").length,
  )
  const events = createMemo(() =>
    rows()
      .flatMap(({ run }) => run.events?.map((event) => ({ run, event })) ?? [])
      .sort((a, b) => b.event.at - a.event.at),
  )
  const active = () =>
    rows().some(({ run }) => !isSettled(run.state)) || waiting() > 0
  const clock = createNow(() => p.mission.now === undefined && active())
  const now = () => p.mission.now ?? clock()
  const elapsed = () => {
    const { startedAt, endedAt } = p.mission.run
    const end = endedAt ?? (active() ? now() : undefined)
    return startedAt !== undefined &&
      end !== undefined &&
      Number.isFinite(end - startedAt)
      ? formatDuration(Math.max(0, end - startedAt))
      : undefined
  }
  let main!: HTMLElement
  return (
    <>
      <section
        aria-label="Needs you"
        tabindex="0"
        class={`${panel} h-[30rem] max-h-full @[861px]:h-auto grid grid-cols-[minmax(0,1fr)] content-start gap-3.5 border-b border-border @[861px]:col-start-2 @[861px]:row-start-1 @[861px]:border-b-0 @[861px]:border-l`}
      >
        <h2 class={heading}>
          Needs you{" "}
          <span class="ml-1 font-normal text-muted-foreground tabular-nums">
            {waiting()}
          </span>
          <Show when={p.example}>
            <span class="float-right text-muted-foreground font-normal">
              Example
            </span>
          </Show>
        </h2>
        <For
          each={requests()}
          keyed={(r) => JSON.stringify([r.run.id, r.item.id])}
        >
          {(r) => {
            const ids = () => ({ runId: r().run.id, requestId: r().item.id })
            const approval = () => {
              const i = r().item
              return i.type === "approval" ? i : undefined
            }
            const question = () => {
              const i = r().item
              return i.type === "question" ? i : undefined
            }
            return (
              <div class="grid min-w-0 gap-1.5">
                <span class="text-xs text-muted-foreground">
                  {r().run.title}
                </span>
                <Show when={approval()}>
                  {(a) => (
                    <RequestCard
                      item={a()}
                      respond={(approved) =>
                        p.onAction({ ...ids(), type: "respond", approved })
                      }
                    />
                  )}
                </Show>
                <Show when={question()}>
                  {(q) => (
                    <Question
                      class="rounded-card p-4 shadow-card"
                      questions={q().questions}
                      state={q().state}
                      answers={q().answers}
                      onSubmit={(answers) =>
                        p.onAction({ ...ids(), type: "answer", answers })
                      }
                    />
                  )}
                </Show>
              </div>
            )
          }}
        </For>
        <Show when={!waiting()}>
          <p role="status">Nothing waiting.</p>
        </Show>
      </section>
      <section
        ref={main}
        tabindex="0"
        aria-label="Mission"
        class={`${panel} @[861px]:col-start-1 @[861px]:row-start-1`}
      >
        <div class="mb-4 flex items-start justify-between gap-2">
          <div class="flex min-w-0 flex-wrap items-baseline gap-2 py-1.5">
            <h2 class={heading}>{p.mission.title}</h2>
            <span class="text-muted-foreground tabular-nums">
              {[elapsed(), totalCost(rows().map((r) => r.run))]
                .filter(Boolean)
                .join(", ")}
            </span>
          </div>
          <Show when={active()}>
            <StopAll
              stop={() => p.onAction({ type: "stop", runId: p.mission.run.id })}
              focus={() => main.focus({ preventScroll: true })}
            />
          </Show>
        </div>
        <Lanes
          class="p-0 shadow-none"
          now={now()}
          lanes={rows().map(({ run, level }) => ({
            id: run.id,
            title: run.title,
            level,
            state: run.state,
            spans: run.spans,
            note: formatCost(run.cost),
          }))}
        />
        <h3 class={`${heading} mt-6 mb-3`}>Latest</h3>
        <For
          each={events()}
          keyed={(r) => JSON.stringify([r.run.id, r.event.id])}
          fallback={<p>No activity yet.</p>}
        >
          {(r) => (
            <div class="grid grid-cols-[30%_minmax(0,1fr)_auto] gap-2 py-1 text-muted-foreground">
              <span class="text-foreground">{r().run.title}</span>
              <span>{r().event.title}</span>
              <span class="tabular-nums">{age(now(), r().event.at)}</span>
            </div>
          )}
        </For>
      </section>
    </>
  )
}
function age(now: number | undefined, at: number) {
  if (now === undefined || !Number.isFinite(now - at)) return
  return now <= at ? "now" : formatDuration(now - at)
}
function StopAll(p: { stop: () => void | Promise<void>; focus: () => void }) {
  const [confirm, ask] = createSignal(false),
    [busy, setBusy] = createSignal(false),
    [error, fail] = createSignal(false)
  let lock = false
  async function stop() {
    if (lock || !confirm()) return
    lock = true
    fail(false)
    setBusy(true)
    try {
      await p.stop()
    } catch {
      lock = false
      setBusy(false)
      fail(true)
    }
  }
  return (
    <div class="grid shrink-0 justify-items-end gap-3">
      <Button
        type="button"
        variant="outline"
        class="w-24"
        aria-disabled={busy() ? "true" : "false"}
        onClick={() => {
          if (!lock) {
            ask(!confirm())
            fail(false)
          }
        }}
      >
        {confirm() ? "Cancel" : "Stop all"}
      </Button>
      <Show when={confirm()}>
        <Button
          type="button"
          class="w-24"
          aria-disabled={busy() ? "true" : "false"}
          onClick={(e) => {
            if (e.currentTarget.matches(":focus")) p.focus()
            void stop()
          }}
        >
          {busy() ? "Stopping…" : "Confirm"}
        </Button>
      </Show>
      <Show when={error()}>
        <span role="alert" class="w-24 text-failure">
          Could not stop. Try again.
        </span>
      </Show>
    </div>
  )
}
