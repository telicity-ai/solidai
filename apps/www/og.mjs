// Run from the repository root after site:build with the same SITE_URL.
import { once } from "node:events"
import { chromium } from "playwright"
import { base } from "../../scripts/site.mjs"
import { serve } from "./serve.mjs"

const server = serve()
await once(server, "listening")
const browser = await chromium.launch({ channel: "chromium" })
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    colorScheme: "light",
    reducedMotion: "reduce",
  })
  await page.goto("http://127.0.0.1:" + server.address().port + base + "/")
  await page.evaluate(() => {
    const copy = document.createElement("div")
    const examples = document.createElement("div")
    copy.append(document.querySelector(".logo"), document.querySelector("h1"))
    examples.append(
      document.querySelector("#appr"),
      document.querySelector("#chg"),
    )
    document.body.replaceChildren(copy, examples)
  })
  await page.addStyleTag({
    content: `
    body { background: var(--wall); display:grid; grid-template-columns: 1fr 480px;
      height:100vh; align-items:center; padding:0 72px; gap:48px }
    body > div { display:grid; gap:20px }
    .logo { font-size:36px; line-height:1.05; letter-spacing:-.035em; font-weight:600 }
    h1 { font-size:56px; line-height:1.05; letter-spacing:-.04em; font-weight:600; text-wrap:balance }
  `,
  })
  await page.screenshot({
    path: "apps/www/public/og.png",
    animations: "disabled",
  })
} finally {
  await browser.close()
  server.close()
}
