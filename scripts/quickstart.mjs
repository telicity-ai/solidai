import { guide, items } from "../examples/guide.mjs"
import { drive } from "./drive.mjs"
import { sandbox } from "./sandbox.mjs"

const real = process.argv[2]
if (real && !["registry", "ai-sdk", "tanstack-ai"].includes(real))
  throw Error("Unknown example")
if (real && real !== "registry" && !process.env.OPENAI_API_KEY)
  throw Error("Set OPENAI_API_KEY in your server environment")
await sandbox(
  async ({ base, url, install, run, env, children }) => {
    if (real === "registry") {
      console.log(
        `Copy into .npmrc:\n@solidual:registry=${base}/\nRegistry URL for components.json:\n${url}/{name}.json`,
      )
      await new Promise(() => {})
    }
    async function start(sdk) {
      const app = await install(sdk, base, url, {
        items,
        prepare(write, pkg, ts) {
          const files = guide(sdk, pkg, ts)
          write("src/app.css", '@import "tailwindcss";')
          for (const [path, source] of Object.entries(files))
            write(path, source)
        },
      })
      await drive(app, sdk, env, children, real, run)
    }
    const results = await Promise.allSettled(
      (real ? [real] : ["ai-sdk", "tanstack-ai"]).map(start),
    )
    for (const result of results)
      if (result.status === "rejected") throw result.reason
  },
  real ? 2147483647 : 180000,
)
