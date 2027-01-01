import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { copyFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"
import { chromium } from "playwright"

export async function drive(app, sdk, env, children, real, run) {
  if (!real) copyFileSync(`scripts/fake-${sdk}.ts`, join(app, "model.ts"))
  if (!real) await run(join(app, "node_modules/.bin/tsc"), [], app)
  const child = spawn(
    join(app, "node_modules/.bin/vite"),
    ["--host", "127.0.0.1", "--port", real ? "5173" : "0"],
    {
      cwd: app,
      env: {
        ...env,
        NO_COLOR: "1",
        ...(real ? { OPENAI_API_KEY: process.env.OPENAI_API_KEY } : {}),
      },
      detached: true,
      stdio: ["ignore", "pipe", "inherit"],
    },
  )
  children.add(child)
  let log = ""
  child.stdout.on("data", (chunk) => {
    if (!real) log += chunk
    process.stdout.write(chunk)
  })
  if (real) {
    const [code] = await once(child, "exit")
    if (code) throw Error("Vite failed")
    return
  }
  const url = await new Promise((resolve, reject) => {
    child.stdout.on("data", () => {
      const m = log.match(/http:\/\/127\.0\.0\.1:\d+/)
      if (m) resolve(m[0])
    })
    child.once("exit", () => reject(Error("Vite exited")))
  })
  const browser = await chromium.launch({ channel: "chromium" })
  try {
    const page = await browser.newPage({
      viewport: { width: 280, height: 800 },
    })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on("console", (msg) => {
      if (["warning", "error"].includes(msg.type())) {
        console.log(sdk, msg.text())
        errors.push(msg.text())
      }
    })
    page.on("pageerror", (e) => {
      console.log(e)
      errors.push(e.message)
    })
    await page.goto(url)
    const input = page.locator("textarea")
    async function press(target) {
      await target.waitFor()
      for (let i = 0; i < 30; i++) {
        if (await target.evaluate((e) => e === document.activeElement)) return
        await page.keyboard.press("Tab")
      }
      throw Error("Cannot reach control")
    }
    async function send(value) {
      await press(input)
      await page.keyboard.type(value)
      await page.keyboard.press("Enter")
    }
    const button = (name) =>
      page.getByRole("button", { name, exact: true }).last()
    const visible = (text) =>
      page.getByText(text, { exact: true }).last().waitFor()
    async function audit() {
      await page.addScriptTag({
        path: createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
      })
      const issues = await page.evaluate(async () =>
        (await window.axe.run()).violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target),
        ]),
      )
      assert.deepEqual(issues, [])
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= 280),
      )
    }
    try {
      await send("time?")
      await press(button("Approve"))
      await page.locator("[data-slot=approval][data-state=waiting]").waitFor()
      assert(await button("Send").isDisabled())
      await audit()
      await send("later")
      await visible("1 queued")
      const answer = page.waitForRequest("**/api/chat")
      for (let i = 0; i < 4; i++) await page.keyboard.press("Shift+Tab")
      await press(button("Approve"))
      await page.keyboard.press("Enter")
      await visible("Finished")
      await visible("Later reply")
      await page.locator("[data-slot=tool][data-state=done]").waitFor()
      await page
        .getByText(/\d{4}-\d\d-\d\dT/)
        .last()
        .waitFor()
      assert.equal(log.match(/Reading clock/g)?.length, 1)
      // Send the same approval again, then one the server never asked for.
      const body = (await answer).postDataJSON()
      const forged = JSON.parse(
        JSON.stringify(body).replaceAll(/"(call|id)[^"]*":"[^"]+"/gi, (pair) =>
          pair.replace(/.{4}"$/, 'zzzz"'),
        ),
      )
      for (const data of [body, forged]) {
        const reply = await page.request.post(`${url}/api/chat`, {
          headers: { origin: url },
          data,
        })
        await reply.text()
        assert.equal(log.match(/Reading clock/g)?.length, 1)
      }
      await send("time?")
      await press(
        page
          .locator("[data-slot=approval][data-state=waiting]")
          .getByRole("button", { name: "Deny", exact: true }),
      )
      await page.keyboard.press("Enter")
      await visible("Skipped")
      await page.locator("[data-slot=approval][data-state=stopped]").waitFor()
      assert.equal(log.match(/Reading clock/g)?.length, 1)
      await send("slow")
      await visible("Working")
      await press(button("Stop"))
      await page.waitForTimeout(350)
      await page.keyboard.press("Enter")
      await button("Send").waitFor({ timeout: 1200 })
      await send("hello")
      await visible("Hello there")
      await send("count")
      await visible("Turns: 6")
      // The reply to a sent message is on screen, wherever the reader was.
      await page.waitForFunction(() => {
        const list = document.querySelectorAll("[data-message-id]")
        const box = list[list.length - 1].getBoundingClientRect()
        const view = document.querySelector("[role=region]")
        const { top, bottom } = view.getBoundingClientRect()
        return box.top >= top && box.top < bottom
      })
      await send("break")
      await visible("Reply failed. Try again.")
      await send("retry")
      await page.getByText("Hello there", { exact: true }).nth(1).waitFor()
      await page
        .getByText("Reply failed. Try again.", { exact: true })
        .waitFor({ state: "hidden" })
      await audit()
      assert.deepEqual(errors, [])
      console.log(sdk, "passed")
    } catch (error) {
      console.log(sdk, await page.locator("body").innerText())
      throw error
    }
  } finally {
    await browser.close()
  }
}
