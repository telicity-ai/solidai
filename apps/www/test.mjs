import { strict as assert } from "node:assert"
import { once } from "node:events"
import { readFileSync } from "node:fs"
import axe from "axe-core"
import { chromium } from "playwright"
import { base } from "../../scripts/site.mjs"
import { serve } from "./serve.mjs"

async function homeStory(page) {
  const wall = page.getByRole("region", { name: "Live example" })
  const approval = wall.locator("[data-slot=approval]")
  const log = wall.getByRole("log")
  const field = wall.getByRole("textbox")
  const button = (name) => wall.getByRole("button", { name, exact: true })
  const press = (key) => page.keyboard.press(key)
  async function tabTo(target, backwards = false) {
    for (let i = 0; i < 35; i++) {
      if (
        await target.evaluateAll((nodes) =>
          nodes.includes(document.activeElement),
        )
      )
        return
      await press(backwards ? "Shift+Tab" : "Tab")
    }
    assert.fail("Cannot reach " + target)
  }
  async function activate(name, backwards = false) {
    await tabTo(button(name), backwards)
    await press("Enter")
  }
  const layout = () =>
    wall
      .locator(".cols > div > *")
      .evaluateAll((nodes) =>
        nodes.map((node) => [node.offsetTop, node.offsetHeight]),
      )
  const initial = await layout()
  const state = async (expected) => {
    assert.equal(await approval.getAttribute("data-state"), expected)
    assert.deepEqual(await layout(), initial)
  }
  await state("waiting")
  await tabTo(wall.getByRole("radio").first())
  await press("Enter")
  const chosen = wall.locator("[data-chosen]")
  assert.match(await chosen.innerText(), /fix\/duplicate-events/)
  await activate("Deny")
  await state("stopped")
  assert.ok(
    await approval
      .getByText("Nothing was changed", { exact: true })
      .isVisible(),
  )
  await activate("Ask again")
  await state("waiting")
  await tabTo(field)
  await page.keyboard.type("Check retries")
  await press("Enter")
  await wall.getByText("Queued: Check retries").waitFor({ timeout: 2000 })
  await activate("Approve", true)
  await state("running")
  const streamed = () =>
    log.getByText("Checking schema…").waitFor({ timeout: 3000 })
  await streamed()
  await activate("Stop")
  await state("stopped")
  const stopped = await log.innerText()
  await page.waitForTimeout(1000)
  assert.equal(await log.innerText(), stopped)
  assert.doesNotMatch(stopped, /Migration complete/)
  assert.match(await chosen.innerText(), /fix\/duplicate-events/)
  await activate("Restart")
  await state("waiting")
  assert.equal(await chosen.count(), 0)
  assert.doesNotMatch(await wall.innerText(), /Check retries/)
  await activate("Approve", true)
  await streamed()
  await activate("Restart")
  await page.waitForTimeout(1000)
  await state("waiting")
  assert.match(await log.innerText(), /Awaiting approval/)
  await activate("Approve", true)
  await log.getByText("Migration complete.").waitFor({ timeout: 6000 })
  await state("done")
  assert.ok(await button("Send").isDisabled())
}

const server = serve()
await once(server, "listening")
const url = "http://127.0.0.1:" + server.address().port + base
const browser = await chromium.launch({ channel: "chromium" })
try {
  const { entries } = JSON.parse(
    readFileSync(new URL("./generated/content.json", import.meta.url)),
  )
  const paths = [
    "/",
    "/docs",
    ...new Set(entries.map((e) => "/" + e.section)),
    ...entries.map((e) => e.path),
    "/missing",
  ]
  const problems = new Set()
  const page = await browser.newPage()
  page.on("console", (m) => {
    if (
      ["warning", "error"].includes(m.type()) &&
      !m.text().includes("404 (Not Found)")
    )
      problems.add(page.url() + " " + m.text())
  })
  page.on("pageerror", (e) => problems.add(page.url() + " " + e.stack))
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme })
    for (const path of paths) {
      const resp = await page.goto(url + path)
      assert.equal(resp.status(), path === "/missing" ? 404 : 200)
      await page.waitForSelector("main h1")
      await page.addScriptTag({ content: axe.source })
      for (const width of path === "/"
        ? [280, 320, 390, 768, 1440]
        : [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        const errors = await page.evaluate(async () => {
          const issues = []
          if (document.documentElement.scrollWidth > innerWidth)
            issues.push("overflow " + document.documentElement.scrollWidth)
          if (document.body.textContent.includes("Retry example"))
            issues.push("demo failed")
          const { violations } = await window.axe.run()
          for (const v of violations)
            issues.push(
              v.id +
                " " +
                v.nodes
                  .map((n) => n.target + " " + n.failureSummary)
                  .join(", "),
            )
          return issues
        })
        for (const e of errors) {
          const msg = path + " " + colorScheme + " " + width + " " + e
          problems.add(msg)
          console.error(msg)
        }
      }
    }
  }
  if (problems.size) console.error([...problems])
  assert.equal(problems.size, 0)
  await page.goto(url + "/")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await homeStory(page)
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto(url + "/")
  await page.keyboard.press("Control+k")
  const search = page.getByRole("dialog").getByRole("textbox")
  for (const query of ["Code you can copy", "hook for syntax highlighting"]) {
    await search.fill(query)
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "Code Block", exact: true })
      .waitFor({ timeout: 2000 })
  }
  await search.fill("code-block")
  await page.keyboard.press("Enter")
  await page.waitForURL("**/components/code-block/", { timeout: 4000 })
  assert.equal(
    await page.evaluate(() => document.activeElement.tagName),
    "MAIN",
  )
  await page.getByRole("button", { name: "Code", exact: true }).click()
  assert.ok(
    (await page.locator("article pre").first().innerText()).includes(
      "export default",
    ),
  )
  await page.getByText("Preview", { exact: true }).click()
  await page.getByRole("button", { name: "Narrow preview" }).click()
  await page.getByRole("button", { name: "Toggle preview theme" }).click()
  assert.equal(await page.locator(".stage.light").count(), 1)
  assert.equal(await page.title(), "Code Block component for Solid 2 · solidai")
  await page.getByRole("button", { name: "Toggle theme", exact: true }).click()
  await page.reload()
  assert.equal(await page.locator("html.dark").count(), 0)
  await page.getByRole("button", { name: "Toggle theme", exact: true }).click()
  await page.reload()
  assert.equal(await page.locator("html.dark").count(), 1)
  await page.goto(url + "/components")
  await page.evaluate(() => window.scrollTo(0, 450))
  await page.waitForTimeout(150)
  await page.locator("nav a").first().click()
  await page.waitForURL("**/docs/")
  assert.equal(await page.evaluate(() => scrollY), 0)
  await page.goBack()
  await page.waitForFunction(() => scrollY === 450, null, { timeout: 2000 })
  assert.equal(problems.size, 0, [...problems].join("\n"))
  // Force a failure in the clock demo, then use the rest of the detail page.
  await page.addInitScript(() => {
    Date.prototype.toLocaleTimeString = () => {
      throw Error("Clock unavailable")
    }
  })
  await page.goto(url + "/components/now")
  await page.getByText("Retry example").waitFor({ timeout: 3000 })
  await page.getByRole("button", { name: "Code", exact: true }).click()
  assert.ok(
    (await page.locator("article pre").first().innerText()).includes(
      "createNow",
    ),
  )
  console.log("Passed", paths.length, "pages × 2 themes × 4 widths")
} finally {
  await browser.close()
  server.close()
}
