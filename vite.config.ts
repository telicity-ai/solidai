import solid from "@solidjs/vite-plugin"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"
export default defineConfig({
  plugins: [solid()],
  optimizeDeps: { include: ["@solidual/primitives > axe-core"] },
  resolve: { alias: { "~": import.meta.dirname } },
  test: {
    setupFiles: ["./test/setup.ts"],
    projects: [
      {
        extends: true,
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: ["{packages,registry,test}/**/*.test.{ts,tsx,mjs}"],
          exclude: ["**/*.browser.test.*"],
        },
      },
      {
        extends: true,
        test: {
          name: "browser",
          include: ["{packages,registry,test}/**/*.browser.test.{ts,tsx}"],
          browser: {
            enabled: true,
            commands: {
              async wheelUp({ page, iframe }) {
                await iframe.getByRole("region", { name: "Messages" }).hover()
                await page.mouse.wheel(0, -320)
              },
            },
            headless: true,
            provider: playwright({ launchOptions: { channel: "chromium" } }),
            instances: [{ browser: "chromium" }],
            screenshotFailures: false,
          },
        },
      },
    ],
  },
})
