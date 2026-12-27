// biome-ignore-all lint/a11y/noNoninteractiveTabindex: Scrollable regions need keyboard access even when they contain only text.
import type { DiffHunk } from "@solidual/core"
import {
  createMemo,
  createSignal,
  For,
  Match,
  omit,
  Show,
  Switch,
} from "solid-js"
import { ContextMeter } from "~/registry/agent/context-meter"
import { Diff } from "~/registry/agent/diff"
import { FileTree } from "~/registry/agent/file-tree"
import { Message, MessageContent } from "~/registry/agent/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "~/registry/agent/message-scroller"
import { Plan } from "~/registry/agent/plan"
import {
  PromptInput,
  PromptInputActions,
  PromptInputSubmit,
  PromptInputTextarea,
} from "~/registry/agent/prompt-input"
import { Reasoning } from "~/registry/agent/reasoning"
import { StreamText } from "~/registry/agent/stream-text"
import { Subagent } from "~/registry/agent/subagent"
import { Tool } from "~/registry/agent/tool"
import { Trace, TraceStep } from "~/registry/agent/trace"
import {
  BlockFrame,
  center,
  type FrameProps,
  RequestCard,
  side,
} from "~/registry/blocks/block-frame"
import { exampleRuns, type WorkspaceRun } from "./data"

export type WorkspaceAction = { runId: string } & (
  | { type: "select" | "stop" }
  | { type: "send"; text: string }
  | { type: "respond"; requestId: string; approved: boolean }
  | { type: "file"; path: string }
  | {
      type: "decide"
      path: string
      hunkId: string
      decision: DiffHunk["decision"]
    }
)
export type WorkspaceProps = FrameProps & {
  runs?: readonly WorkspaceRun[]
  example?: boolean
  value?: string
  onAction: (action: WorkspaceAction) => void | Promise<void>
}
export function Workspace(p: WorkspaceProps) {
  const runs = () => p.runs ?? exampleRuns
  const selected = createMemo(
    () => runs().find((r) => r.id === p.value) ?? runs()[0],
  )
  return (
    <BlockFrame
      data-slot="workspace"
      {...omit(p, "runs", "value", "example", "onAction")}
      listLabel="Tasks"
      runs={runs()}
      selected={selected()?.id}
      example={p.example || !p.runs}
      selectItem={(runId) => p.onAction({ type: "select", runId })}
    >
      <For
        each={[selected()].filter((r) => r !== undefined)}
        keyed={(r) => r.id}
        fallback={<p class={center}>No tasks yet.</p>}
      >
        {(run) => <Session run={run()} onAction={p.onAction} />}
      </For>
    </BlockFrame>
  )
}
function Session(p: {
  run: WorkspaceRun
  onAction: WorkspaceProps["onAction"]
}) {
  const file = createMemo(
    () => p.run.files.findLast((f) => f.path === p.run.path) ?? p.run.files[0],
  )
  const [failed, setFailed] = createSignal(false)
  let stopping = false
  async function stop() {
    if (stopping) return
    stopping = true
    setFailed(false)
    try {
      await p.onAction({ type: "stop", runId: p.run.id })
    } catch {
      setFailed(true)
    } finally {
      stopping = false
    }
  }
  return (
    <>
      <section
        aria-label="Conversation"
        class={`${center} flex flex-col gap-4`}
      >
        <MessageScrollerProvider autoScroll>
          <MessageScroller class="min-h-0 flex-1 h-auto">
            <MessageScrollerViewport>
              <MessageScrollerContent
                messages={p.run.messages}
                anchor={(m) => m.from === "user"}
              >
                {(m) => (
                  <Message from={m().from}>
                    <MessageContent class="grid gap-4">
                      <Show when={m().activity?.length}>
                        <Trace
                          steps={m().activity}
                          renderStep={(s) => (
                            <Switch fallback={<TraceStep step={s()} />}>
                              <Match when={s().kind === "reasoning"}>
                                <Reasoning
                                  state={s().state}
                                  label={s().title}
                                  text={s().detail}
                                />
                              </Match>
                              <Match when={s().kind === "tool"}>
                                <Tool step={s()} />
                              </Match>
                              <Match when={s().kind === "subagent"}>
                                <Subagent step={s()} />
                              </Match>
                            </Switch>
                          )}
                        />
                      </Show>
                      <Show when={m().from === "assistant"} fallback={m().text}>
                        <StreamText text={m().text} streaming={m().streaming} />
                      </Show>
                      <Show when={m().approval}>
                        {(item) => (
                          <RequestCard
                            item={item()}
                            respond={(approved) =>
                              p.onAction({
                                type: "respond",
                                runId: p.run.id,
                                requestId: item().id,
                                approved,
                              })
                            }
                          />
                        )}
                      </Show>
                    </MessageContent>
                  </Message>
                )}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>
        <PromptInput
          class="max-h-[55%] overflow-auto shrink-0"
          status={p.run.state === "running" ? "streaming" : "ready"}
          disabled={p.run.state === "waiting"}
          disabledReason="Answer the request first."
          onStop={stop}
          onSubmit={(text) =>
            p.onAction({ type: "send", runId: p.run.id, text })
          }
        >
          <PromptInputTextarea />
          <PromptInputActions>
            <Show when={failed() && p.run.state === "running"}>
              <span role="alert" class="text-failure">
                Could not stop. Try again.
              </span>
            </Show>
            <PromptInputSubmit />
          </PromptInputActions>
        </PromptInput>
      </section>
      <section aria-label="Task details" tabindex="0" class={side}>
        <Plan steps={p.run.plan} class="p-0 shadow-none" />
        <div class="grid min-w-0 gap-3">
          <h2 class="m-0! text-sm! font-medium tracking-normal!">Changes</h2>
          <Show when={p.run.files.length} fallback={<p>No changes yet.</p>}>
            <FileTree
              class="p-1 shadow-none"
              files={p.run.files}
              value={file()?.path}
              onValueChange={(path) =>
                p.onAction({ type: "file", runId: p.run.id, path })
              }
            />
            <Show when={file()}>
              {(f) => (
                <Diff
                  class="bg-muted/30 shadow-none"
                  file={f()}
                  onDecide={(hunkId, decision) =>
                    p.onAction({
                      type: "decide",
                      runId: p.run.id,
                      path: f().path,
                      hunkId,
                      decision,
                    })
                  }
                />
              )}
            </Show>
          </Show>
        </div>
        <Show when={p.run.context}>
          {(usage) => <ContextMeter usage={usage()} />}
        </Show>
      </section>
    </>
  )
}
