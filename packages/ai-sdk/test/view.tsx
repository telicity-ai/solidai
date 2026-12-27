import { createChat } from "../src/index"
export function View() {
  const chat = createChat({
    messages: [
      {
        id: "first",
        role: "user",
        parts: [{ type: "text", text: "Initial text" }],
      },
    ],
  })
  return <p>{chat.messages[0]?.parts[0]?.text}</p>
}
