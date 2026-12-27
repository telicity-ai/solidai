import { type Accessor, createEffect, createMemo, createSignal } from "solid-js"

const listeners = new Set<(now: number) => void>()
let timer: ReturnType<typeof setInterval> | undefined

/**
 * The current time, ticking once a second and only while `active()` is true.
 * Every caller shares one timer. The value is undefined until the page runs,
 * so server markup never disagrees with the browser.
 */
export function createNow(
  active: Accessor<boolean>,
): Accessor<number | undefined> {
  const [now, setNow] = createSignal<number>()
  createEffect(createMemo(active), (on) => {
    if (!on) return
    setNow(Date.now())
    listeners.add(setNow)
    timer ??= setInterval(() => {
      const time = Date.now()
      for (const update of listeners) update(time)
    }, 1000)
    return () => {
      listeners.delete(setNow)
      if (!listeners.size) {
        clearInterval(timer)
        timer = undefined
      }
    }
  })
  return now
}
