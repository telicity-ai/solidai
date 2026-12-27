import { ArrowUp, Circle, CircleCheck, MessageCircleQuestion } from "lucide"
import { createSignal, Show } from "solid-js"
import { TraceIcon, TraceLine } from "~/registry/agent/trace"
import { Badge } from "~/registry/ui/badge"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"
import { Textarea } from "~/registry/ui/textarea"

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
export function HomeDemo() {
  const [answer, setAnswer] = createSignal("")
  const [branch, setBranch] = createSignal("")
  const [message, setMessage] = createSignal("")
  const [queued, setQueued] = createSignal("")
  function restart() {
    setAnswer("")
    setBranch("")
    setMessage("")
    setQueued("")
  }
  return (
    <section class="wall ui" aria-label="Live example">
      <div class="w cols">
        <div>
          <div id="chat" class="card grid gap-4">
            <p class="bub">
              Some payments go through twice. Find out why and fix it.
            </p>
            <div class="tr">
              {[
                "Read webhook.ts",
                "Found two matching events",
                "Edited webhook.ts",
              ].map((s, i) => (
                <div class="tl">
                  <Icon icon={CircleCheck} />
                  {s}
                  <small class="e">{i + 2}s</small>
                </div>
              ))}
            </div>
            <p>
              The same event can arrive twice, 40ms apart. I added a check so
              each one is handled once.
            </p>
          </div>
          <div id="ques" class="card col">
            <div class="row">
              <Icon icon={MessageCircleQuestion} />
              Where should I push the fix?
            </div>
            {["fix/duplicate-events", "main"].map((name) => (
              <button
                type="button"
                class="opt"
                aria-pressed={branch() === name ? "true" : "false"}
                onClick={() => setBranch(name)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div id="appr" class={["card col", { live: !answer() }]}>
            <div class="row">
              <Badge variant={answer() ? "neutral" : "waiting"}>
                {answer() || "Your turn"}
              </Badge>
              <span class="mut">Database</span>
            </div>
            <strong>Run the migration on staging?</strong>
            <p class="mut">Adds a table to track processed events.</p>
            <code class="code">pnpm db:migrate --env staging</code>
            <div class="row">
              <Show
                when={!answer()}
                fallback={
                  <Button variant="soft" onClick={() => setAnswer("")}>
                    Ask again
                  </Button>
                }
              >
                <Button onClick={() => setAnswer("You approved")}>
                  Approve
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setAnswer("You denied")}
                >
                  Deny
                </Button>
              </Show>
            </div>
          </div>
          <div id="chg" class="card col">
            <div class="row">
              webhook.ts<span class="e mut">2 changes</span>
            </div>
            <div class="df">
              <div class="d">− await charge(event)</div>
              <div class="a">+ if (await claim(event.id))</div>
              <div class="plus">+ await charge(event)</div>
            </div>
          </div>
          <form
            class="card col"
            onSubmit={(e) => {
              e.preventDefault()
              setQueued(message())
              setMessage("")
            }}
          >
            <Textarea
              aria-label="Message the agent"
              placeholder="Add something for the agent"
              value={message()}
              onInput={(e) => setMessage(e.currentTarget.value)}
            />
            <div class="row">
              <span role="status" class="mut">
                {queued() ? "Queued: " + queued() : "Ask before running"}
              </span>
              <Button
                class="e"
                size="icon"
                type="submit"
                aria-label="Queue message"
                disabled={!message().trim()}
              >
                <Icon icon={ArrowUp} />
              </Button>
            </div>
          </form>
        </div>
        <div>
          <div class="card tr">
            <div class="tl">
              <Icon icon={CircleCheck} />
              Find the duplicate
            </div>
            <div class="tl">
              <Icon icon={CircleCheck} />
              Add a check
            </div>
            <div class="row">
              <Icon icon={answer() ? Circle : MessageCircleQuestion} />
              {answer() || "Waiting for approval"}
            </div>
            <div class="tl">
              <Icon icon={Circle} />
              Run tests
            </div>
          </div>
          <div class="card col">
            <div class="row">
              Context<span class="mut e">124k / 200k</span>
            </div>
            <div class="meter">
              <i class="bg-foreground w-[62%]" />
            </div>
            <p class="mut">76k tokens left</p>
          </div>
          <div class="card">
            <pre class="term" id="term">
              $ pnpm test webhook{"\n\n"}
              <span class="bad">1 test failed</span>handles repeated events
              {"\n\n"}Expected 1 charge{"\n"}Received 2
            </pre>
          </div>
        </div>
        <div class="wallfoot">
          <span>Sample task and data</span>
          <Button variant="ghost" onClick={restart}>
            Restart
          </Button>
        </div>
      </div>
    </section>
  )
}
