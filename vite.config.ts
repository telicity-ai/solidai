import { readFileSync } from "node:fs"
import solid from "@solidjs/vite-plugin"
import tailwind from "@tailwindcss/vite"
import { playwright } from "@vitest/browser-playwright"
import type { Plugin } from "vite"
import { defineConfig } from "vitest/config"

interface Rules {
  [key: string]: string | Rules
}
function serialize(rules: Rules, prefix = ""): string {
  return Object.entries(rules)
    .map(([key, value]) =>
      typeof value === "string"
        ? `${prefix}${key}:${value};`
        : `${key}{${serialize(value, prefix)}}`,
    )
    .join("")
}
export function registryStyles(): Plugin {
  return {
    name: "registry-styles",
    enforce: "pre",
    transform(source, id) {
      if (!id.endsWith(".css") || !source.includes("@registry-styles;")) return
      const styles = ["tokens", "theme"].map((name) => {
        const path = `${import.meta.dirname}/registry/style/${name}.meta.json`
        this.addWatchFile(path)
        const { cssVars, css } = JSON.parse(readFileSync(path, "utf8"))
        const scope = name === "theme" ? ":not(.neutral)" : ""
        return (
          serialize(
            {
              "@theme inline": cssVars.theme,
              [`:root${scope}`]: cssVars.light,
              [`.dark${scope}`]: cssVars.dark,
            },
            "--",
          ) + serialize(css ?? {})
        )
      })
      return source.replace("@registry-styles;", styles.join("\n"))
    },
  }
}

export default defineConfig({
  plugins: [registryStyles(), tailwind(), solid()],
  // Found late, these would reload the browser tests half way.
  optimizeDeps: {
    include: [
      "axe-core",
      "shiki/core",
      "shiki/engine/javascript",
      "shiki/langs",
    ],
  },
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
