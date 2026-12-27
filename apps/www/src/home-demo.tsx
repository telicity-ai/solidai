import { createEffect, createSignal, Show } from "solid-js"
import {
  Approval,
  ApprovalNote,
  ApprovalPreview,
  ApprovalTitle,
} from "~/registry/agent/approval"
import { ContextMeter } from "~/registry/agent/context-meter"
import { Marker } from "~/registry/agent/marker"
import { Message, MessageContent } from "~/registry/agent/message"
import {
  PromptInput,
  PromptInputActions,
  PromptInputSubmit,
  PromptInputTextarea,
} from "~/registry/agent/prompt-input"
import { Question } from "~/registry/agent/question"
import { Reasoning } from "~/registry/agent/reasoning"
import { StreamText } from "~/registry/agent/stream-text"
import { Terminal } from "~/registry/agent/terminal"
import { Tool } from "~/registry/agent/tool"
import { Trace, TraceIcon, TraceLine, TraceTitle } from "~/registry/agent/trace"
import { Button } from "~/registry/ui/button"

const states = [
  ["queued", "Tests are next"],
  ["running", "Running tests"],
  ["waiting", "Run the tests?"],
  ["done", "Tests passed"],
  ["failed", "1 test failed"],
  ["stopped", "Tests stopped"],
] as const
export function States() {
  return (
    <div class="big">
      {states.map(([state, title]) => (
        <div>
          <TraceLine state={state} class={["tl", state]}>
            <TraceIcon />
            {title}
          </TraceLine>
          <code>{state}</code>
        </div>
      ))}
    </div>
  )
}

const command = "pnpm migrate:staging"
const output = [
  "Connecting to staging…",
  "Checking schema…",
  "Creating processed_events…",
  "Adding unique event ID…",
  "Migration complete.",
]
const progress = {
  waiting: "Waiting for approval",
  running: "Running migration",
  done: "Migration complete",
  stopped: "Migration stopped",
}

function SampleRun() {
  const [state, setState] = createSignal<keyof typeof progress>("waiting")
  const [answer, setAnswer] = createSignal<"approved" | "denied">()
  const [lines, setLines] = createSignal(0)
  const [answers, setAnswers] = createSignal<Record<string, string[]>>()
  const [queued, setQueued] = createSignal("")

  createEffect(
    () => state(),
    (current) => {
      if (current !== "running") return
      let count = 1
      const timer = window.setInterval(() => {
        setLines(++count)
        if (count === output.length) setState("done")
      }, 850)
      return () => window.clearInterval(timer)
    },
  )

  return (
    <>
      <div>
        <div id="chat" class="card grid content-start gap-4">
          <Message from="user">
            <MessageContent>
              Some payments go through twice. Find out why and fix it.
            </MessageContent>
          </Message>
          <Trace>
            <Tool
              step={{
                id: "read",
                kind: "tool",
                state: "done",
                title: "Read webhook.ts",
                output: "await charge(event)",
              }}
            />
            <Reasoning
              state="done"
              label="Found duplicate events"
              text="A retry can deliver the same event twice. Check its ID before charging."
            />
            <Tool
              step={{
                id: "edit",
                kind: "tool",
                state: "done",
                title: "Updated webhook.ts",
                output: "Added a check for previously processed events.",
              }}
            />
          </Trace>
          <Message from="assistant">
            <MessageContent>
              <StreamText text="The same event can arrive twice. I added a check so each payment is handled once." />
            </MessageContent>
          </Message>
        </div>
        <div id="ques" class="card">
          <Question
            state={answers() ? "done" : "waiting"}
            answers={answers()}
            questions={[
              {
                id: "branch",
                title: "Which branch?",
                options: [
                  { value: "fix", label: "fix/duplicate-events" },
                  { value: "main", label: "main" },
                ],
              },
            ]}
            onSubmit={(value) => {
              setAnswers(value)
            }}
          />
        </div>
      </div>
      <div>
        <Approval
          id="appr"
          state={state()}
          request={{ id: "migration", answer: answer() }}
          labels={{
            denied: "You denied the migration",
            done: "Ran the migration",
          }}
          onRespond={(ok) => {
            setAnswer(ok ? "approved" : "denied")
            setLines(ok ? 1 : 0)
            setState(ok ? "running" : "stopped")
          }}
          onAskAgain={() => {
            setAnswer(undefined)
            setState("waiting")
          }}
        >
          <ApprovalTitle>Run the migration on staging?</ApprovalTitle>
          <ApprovalNote>Adds a table to track processed events.</ApprovalNote>
          <ApprovalPreview>{command}</ApprovalPreview>
        </Approval>
        <div id="chg" class="card grid gap-3">
          <div class="row">
            webhook.ts<span class="e mut">Proposed change</span>
          </div>
          <div class="df">
            <div class="d">− await charge(event)</div>
            <div class="a">+ if (await claim(event.id))</div>
            <div class="a">+ {"  "}await charge(event)</div>
          </div>
        </div>
        <PromptInput
          status={state() === "running" ? "streaming" : "ready"}
          onStop={() => setState("stopped")}
          onSubmit={(text) => {
            setQueued(text)
          }}
        >
          <PromptInputTextarea placeholder="Add something for the agent" />
          <PromptInputActions>
            <span
              role="status"
              class="min-w-0 flex-1 truncate text-muted-foreground"
              title={queued()}
            >
              {queued() ? "Queued: " + queued() : progress[state()]}
            </span>
            <PromptInputSubmit />
          </PromptInputActions>
        </PromptInput>
      </div>
      <div>
        <div class="card">
          <Trace>
            <TraceLine state="done">
              <TraceIcon />
              <TraceTitle>Found the duplicate</TraceTitle>
            </TraceLine>
            <TraceLine state="done">
              <TraceIcon />
              <TraceTitle>Added a check</TraceTitle>
            </TraceLine>
            <TraceLine state={state()}>
              <TraceIcon />
              <TraceTitle>{progress[state()]}</TraceTitle>
            </TraceLine>
          </Trace>
        </div>
        <div class="card">
          <ContextMeter
            usage={{
              limit: 200000,
              segments: [
                { id: "system", label: "System", tokens: 18000 },
                { id: "tools", label: "Tools", tokens: 36000 },
                { id: "chat", label: "Messages", tokens: 70000 },
              ],
            }}
          />
        </div>
        <div class="card min-h-56">
          <Terminal
            command={command}
            state={state()}
            output={
              lines()
                ? output.slice(0, lines()).join("\n")
                : state() === "stopped"
                  ? "Migration cancelled."
                  : "Pending migration:\n  processed_events\n\nAwaiting approval."
            }
          />
        </div>
      </div>
    </>
  )
}

export function HomeDemo() {
  const [run, restart] = createSignal(1)
  return (
    <section class="wall ui" aria-label="Live example">
      <div class="w cols">
        <Show keyed when={run()}>
          {(_run) => <SampleRun />}
        </Show>
        <div class="wallfoot">
          <Marker>Sample task and data</Marker>
          <Button variant="ghost" onClick={() => restart((n) => n + 1)}>
            Restart
          </Button>
        </div>
      </div>
    </section>
  )
}
