import { createParser } from "../dist/parse.js"

const answer =
  "A paragraph with **bold** and [docs](/docs). More text and code `x`.\n\n"
    .repeat(750)
    .slice(0, 50000)
for (const reuse of [false, true]) {
  const parse = createParser()
  const times = []
  for (let end = 100; end <= answer.length; end += 100) {
    const update = reuse ? parse : createParser()
    const text = answer.slice(0, end)
    const start = performance.now()
    update(text)
    times.push(performance.now() - start)
  }
  const final = times.at(-1)
  times.sort((a, b) => a - b)
  console.log({
    reuse,
    final,
    median: times[249],
    p95: times[474],
    max: times.at(-1),
  })
}
