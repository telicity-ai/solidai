import { render } from "@solidjs/web"
import { createChat, toSteps } from "@solidual/tanstack-ai"
import { fetchServerSentEvents } from "@tanstack/ai-client"
import { View } from "./View"
import "./app.css"

function App() {
  const chat = createChat({
    threadId: crypto.randomUUID(),
    connection: fetchServerSentEvents("/api/chat"),
  })
  return (
    <View
      messages={chat.messages}
      status={chat.status()}
      error={chat.error()}
      queued={chat.queue().length}
      text={(m) =>
        m.parts.map((p) => (p.type === "text" ? p.content : "")).join("")
      }
      steps={(m) => toSteps(m, { status: chat.status() })}
      respond={chat.respond}
      send={(text) => chat.sendMessage(text)}
      stop={chat.stop}
    />
  )
}
render(() => <App />, document.getElementById("root") as HTMLElement)
