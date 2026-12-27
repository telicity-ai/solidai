import { resolve } from "node:path"
import solid from "@solidjs/vite-plugin"
import tailwind from "@tailwindcss/vite"
import theme from "../../registry/style/theme.meta.json" with { type: "json" }
import tokens from "../../registry/style/tokens.meta.json" with { type: "json" }
import { base } from "../../scripts/site.mjs"
import { registryStyles } from "../../vite.config.ts"

export default {
  base: base + "/",
  plugins: [
    registryStyles(),
    {
      name: "preview-palette",
      enforce: "pre" as const,
      transform(css: string, id: string) {
        if (!id.endsWith("/src/tokens.css")) return
        const palette = { ...tokens.cssVars.light, ...theme.cssVars.light }
        const variables = Object.entries(palette)
          .map(([key, value]) => `--${key}:${value};`)
          .join("")
        return css + `\n.stage.light{${variables}}`
      },
    },
    tailwind(),
    solid({ start: { renderMode: "async" }, ssr: true }),
  ],
  resolve: { alias: { "~": resolve(import.meta.dirname, "../..") } },
}
