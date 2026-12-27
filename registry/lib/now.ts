import { type Accessor, createEffect, createSignal } from "solid-js"
/** The current time, ticking once a second and only while `active()` is true. */
export function createNow(active: Accessor<boolean>): Accessor<number> {
  const [now, setNow] = createSignal(Date.now())
  createEffect(active, (on) => {
    if (!on) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  })
  return now
}
