// Example data
import { createSignal, onSettled } from "solid-js"
import { RunCard } from "~/registry/agent/run-card"
export default function Example() {
  const [start, setStart] = createSignal<number>()
  onSettled(() => {
    setStart(Date.now() - 252000)
  })
  return (
    <RunCard
      run={{
        id: "search",
        title: "Search speed",
        state: "running",
        detail: "Benchmarks",
        startedAt: start(),
        cost: 0.38,
      }}
    />
  )
}
