import type { Element } from "solid-js"

const demos = import.meta.glob<() => Element>("../../registry/**/*.demo.tsx", {
  eager: true,
  import: "default",
})
export const names = Object.keys(demos)
export const view = (name: string) => () => {
  const Demo = demos[name]
  if (!Demo) throw Error(`No demo ${name}`)
  return (
    <div>
      <Demo />
    </div>
  )
}
