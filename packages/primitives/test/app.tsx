import { generateHydrationScript, hydrate, renderToString } from "@solidjs/web"
import { MessagesExample, QuestionsExample } from "./examples"

const app = () => (
  <>
    <MessagesExample />
    <QuestionsExample />
  </>
)
export const html = () => generateHydrationScript() + renderToString(app)
export const mount = (host: HTMLElement) => hydrate(app, host)
