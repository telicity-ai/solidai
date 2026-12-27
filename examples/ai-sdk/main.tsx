import { render } from "@solidjs/web"
import { createChat, toSteps } from "@solidual/ai-sdk"
import { lastAssistantMessageIsCompleteWithApprovalResponses } from "ai"
import { View } from "./View"
import "./app.css"

function App() {
  const chat = createChat({
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  })
  return (
    <View
      messages={chat.messages}
      status={chat.status()}
      error={chat.error()}
      blocked={chat.messages.some((m) =>
        toSteps(m, { status: chat.status() }).some(
          (s) => s.state === "waiting",
        ),
      )}
      text={(m) =>
        m.parts.map((p) => (p.type === "text" ? p.text : "")).join("")
      }
      steps={(m) => toSteps(m, { status: chat.status() })}
      respond={chat.respond}
      send={(text) => chat.sendMessage({ text })}
      stop={chat.stop}
    />
  )
}
render(() => <App />, document.getElementById("root") as HTMLElement)
