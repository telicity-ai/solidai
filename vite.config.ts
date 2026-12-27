import solid from "@solidjs/vite-plugin"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"
export default defineConfig({
  plugins: [solid()],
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
          exclude: ["**/node_modules/**", "**/*.browser.test.*"],
        },
      },
      {
        extends: true,
        test: {
          name: "browser",
          include: ["{packages,registry,test}/**/*.browser.test.{ts,tsx}"],
          exclude: ["**/node_modules/**"],
          browser: {
            enabled: true,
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
