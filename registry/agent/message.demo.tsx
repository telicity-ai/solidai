import { createSignal } from "solid-js"
import {
  Message,
  MessageActions,
  MessageContent,
} from "~/registry/agent/message"
export default function Example() {
  const [detail, set] = createSignal(false)
  return (
    <div class="space-y-3">
      <Message from="user">
        <MessageContent class="shadow-control">
          Fix the login error
        </MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>
          The session cookie expired too early. I fixed it.
          {detail() ? " The example now uses the session lifetime." : ""}
        </MessageContent>
        <MessageActions>
          <button
            type="button"
            class="min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2"
            aria-expanded={detail() ? "true" : "false"}
            onClick={() => set(!detail())}
          >
            {detail() ? "Hide details" : "Show details"}
          </button>
        </MessageActions>
      </Message>
    </div>
  )
}
