import { Terminal } from "~/registry/agent/terminal"
export default function Example() {
  return (
    <Terminal
      command="pnpm test"
      output={"Checking payment retries…\n"}
      state="running"
      cwd="packages/payments"
    />
  )
}
