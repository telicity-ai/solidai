// @vitest-environment node
import { resolve } from "node:path"
import solid from "@solidjs/vite-plugin"
import { renderToString } from "@solidjs/web"
import { createServer } from "vite"
import { expect, test } from "vitest"

test("privileged frames wait for the browser even when the server sees an absolute URL", async () => {
  const server = await createServer({
    configFile: false,
    plugins: [solid({ ssr: true })],
    resolve: { alias: { "~": resolve(".") } },
    server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const { WebPreview } = await server.ssrLoadModule(
      "/registry/agent/web-preview.tsx",
    )
    const page = (sandbox) =>
      renderToString(() => WebPreview({ url: "https://example.test", sandbox }))
    expect(page("allow-scripts Allow-Same-Origin allow-scripts")).not.toContain(
      "<iframe",
    )
    expect(page("")).toContain('sandbox=""')
    expect(page()).toContain('sandbox="allow-scripts allow-forms"')
  } finally {
    await server.close()
  }
})
