import { getRequestListener } from "@hono/node-server"
import solid from "@solidjs/vite-plugin"
import tailwind from "@tailwindcss/vite"
import { defineConfig } from "vite"
import { model } from "./model.ts"
import { route } from "./route.ts"

export default defineConfig({
  resolve: { alias: { "~": import.meta.dirname + "/src" } },
  plugins: [
    solid(),
    tailwind(),
    {
      name: "chat",
      configureServer(server) {
        const post = route(model())
        server.middlewares.use(
          "/api/chat",
          getRequestListener(async (request) => {
            if (
              request.method !== "POST" ||
              request.headers.get("origin") !== new URL(request.url).origin
            )
              return new Response(null, { status: 403 })
            try {
              return await post(request)
            } catch {
              return new Response("Invalid chat request", { status: 400 })
            }
          }),
        )
      },
    },
  ],
})
