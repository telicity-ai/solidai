import { testInstall } from "./sandbox.mjs"

await testInstall(process.argv[2]?.replace(/^@solidual\//, ""))
