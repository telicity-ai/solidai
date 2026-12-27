import { createEffect, createMemo, createSignal, onCleanup } from "solid-js"

export type Action = void | Promise<void>
export function createReorder<T extends { id: string }>(
  items: () => readonly T[],
  change: (items: T[]) => Action,
) {
  const [message, say] = createSignal("")
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal(false)
  const [lifted, lift] = createSignal<string>()
  const [shifts, shift] = createSignal<number[]>([])
  const order = createMemo(() => JSON.stringify(items().map((x) => x.id)))
  let drag:
    | {
        id: string
        index: number
        handle: HTMLElement
        order: string
        root: Element | null
        // Row edges before anything moved, measured from the top of the list.
        edges: { top: number; bottom: number }[]
      }
    | undefined
  let locked = false,
    disposed = false
  let clear = () => {}
  function finish() {
    clear()
    clear = () => {}
    drag = undefined
    lift(undefined)
    shift([])
  }
  onCleanup(() => {
    disposed = true
    clear()
  })
  createEffect(order, (current) => {
    if (drag && drag.order !== current) {
      finish()
      say("List changed. Move cancelled")
    }
  })
  async function run(action: () => Action, success?: () => void) {
    if (locked || disposed) return
    locked = true
    setBusy(true)
    setError(false)
    try {
      await action()
      if (!disposed) success?.()
    } catch {
      if (!disposed) setError(true)
    } finally {
      locked = false
      if (!disposed) setBusy(false)
    }
  }
  function begin(handle: HTMLElement, id: string) {
    const index = items().findIndex((x) => x.id === id)
    if (locked || drag || index < 0) return false
    const root = handle.closest("[data-reorder-list]")
    const top = root?.getBoundingClientRect().top ?? 0
    const edges = Array.from(
      root?.querySelectorAll("[data-reorder-row]") ?? [],
      (row) => {
        const rect = row.getBoundingClientRect()
        return { top: rect.top - top, bottom: rect.bottom - top }
      },
    )
    drag = { id, index, handle, order: order(), root, edges }
    lift(id)
    say(`Lifted ${index + 1} of ${items().length}`)
    return true
  }
  // Slide the rows to where they would land. The list itself changes on drop.
  function preview() {
    if (!drag) return
    const { edges, index, id } = drag
    const from = items().findIndex((x) => x.id === id)
    const own = edges[from],
      target = edges[index]
    if (!own || !target) return
    const next = edges[from + 1],
      last = edges[from - 1]
    const gap = next ? next.top - own.bottom : last ? own.top - last.bottom : 0
    const size = own.bottom - own.top + gap
    shift(
      edges.map((_, i) => {
        if (i === from)
          return index > from
            ? target.bottom - own.bottom
            : target.top - own.top
        if (i > from && i <= index) return -size
        if (i < from && i >= index) return size
        return 0
      }),
    )
  }
  function move(index: number) {
    if (!drag || index < 0 || index >= items().length || drag.index === index)
      return
    drag.index = index
    preview()
    say(`Moved to ${index + 1} of ${items().length}`)
  }
  function cancel() {
    finish()
    say("Move cancelled")
  }
  function drop() {
    if (!drag || drag.order !== order()) return cancel()
    const { id, index, handle } = drag
    finish()
    const list = [...items()]
    const from = list.findIndex((x) => x.id === id)
    const item = list.splice(from, 1)[0]
    if (!item || from === index) return say("Position unchanged")
    list.splice(index, 0, item)
    const focused = handle.matches(":focus")
    void run(
      () => change(list),
      () => {
        const actual = items().findIndex((x) => x.id === id)
        say(
          actual === index
            ? `Dropped at ${index + 1} of ${items().length}`
            : "Position unchanged",
        )
        if (
          focused &&
          document.activeElement === document.body &&
          handle.isConnected
        )
          handle.focus()
      },
    )
  }
  function key(event: KeyboardEvent, id: string) {
    if (event.defaultPrevented) return
    const handle = event.currentTarget as HTMLElement
    if (event.key === " " && !drag) {
      event.preventDefault()
      if (!event.repeat) begin(handle, id)
      return
    }
    if (!drag || drag.id !== id) return
    if (event.key === "Escape") cancel()
    else if (event.key === "Tab") {
      cancel()
      return
    } else if (event.key === " " && !event.repeat) drop()
    else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      move(drag.index + (event.key === "ArrowUp" ? -1 : 1))
      drag.root
        ?.querySelectorAll("[data-reorder-row]")
        [drag.index]?.scrollIntoView?.({ block: "nearest" })
    } else return
    event.preventDefault()
    event.stopPropagation()
  }
  function pointer(event: PointerEvent, id: string) {
    const handle = event.currentTarget as HTMLElement
    const root = handle.closest<HTMLElement>("[data-reorder-list]")
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      !root ||
      !begin(handle, id)
    )
      return
    handle.focus({ preventScroll: true })
    let y = event.clientY,
      frame = 0
    let parent: HTMLElement | null = root
    while (parent && !/(auto|scroll)/.test(getComputedStyle(parent).overflowY))
      parent = parent.parentElement
    const scroll = parent ?? document.scrollingElement
    const startY = y
    function tick() {
      if (!drag) return
      const rect = parent?.getBoundingClientRect()
      const edge =
        y < (rect?.top ?? 0) + 30
          ? -1
          : y > (rect?.bottom ?? innerHeight) - 30
            ? 1
            : 0
      if (scroll && edge && Math.abs(y - startY) > 4)
        scroll.scrollTop += edge * 10
      const { edges } = drag
      if (edges.length && Math.abs(y - startY) > 4) {
        const at = y - (root?.getBoundingClientRect().top ?? 0)
        const target = edges.findIndex((edge) => at < edge.bottom)
        move(target < 0 ? edges.length - 1 : target)
      }
      frame = requestAnimationFrame(tick)
    }
    const update = (e: PointerEvent) => {
      if (e.pointerId === event.pointerId) y = e.clientY
    }
    const end = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return
      if (e.type === "pointercancel") return cancel()
      cancelAnimationFrame(frame)
      update(e)
      tick()
      drop()
    }
    window.addEventListener("pointermove", update)
    window.addEventListener("pointerup", end)
    window.addEventListener("pointercancel", end)
    window.addEventListener("blur", cancel)
    clear = () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("pointermove", update)
      window.removeEventListener("pointerup", end)
      window.removeEventListener("pointercancel", end)
      window.removeEventListener("blur", cancel)
    }
    frame = requestAnimationFrame(tick)
  }
  // Spread on each row. Rows glide only during a move, so a drop never replays it.
  const row = (id: string, index: number) => ({
    "data-reorder-row": "",
    "data-id": id,
    "data-lifted": lifted() === id ? "true" : undefined,
    style: {
      translate: shifts()[index] ? `0 ${shifts()[index]}px` : undefined,
      transition:
        lifted() === undefined
          ? undefined
          : "translate 160ms var(--ease-out-strong)",
    },
  })
  return { key, pointer, row, lifted, message, busy, error, run, cancel }
}

// A single editor per list keeps a failed save open with its draft intact.
export function createListEditor<T extends { id: string }>(
  items: () => readonly T[],
  root: () => HTMLElement,
  sort: ReturnType<typeof createReorder<T>>,
  update: (id: string, text: string) => Action,
) {
  const [editing, setEdit] = createSignal<string>()
  const [draft, write] = createSignal("")
  const [confirm, ask] = createSignal<string>()
  createEffect(
    () => ({
      ids: items().map((x) => x.id),
      editor: editing(),
      pending: confirm(),
    }),
    ({ ids, editor, pending }) => {
      if (editor !== undefined && !ids.includes(editor)) setEdit(undefined)
      if (pending !== undefined && !ids.includes(pending)) ask(undefined)
    },
  )
  function focus(id: string, input = false) {
    queueMicrotask(() => {
      const card = root()
      if (!card?.isConnected) return
      const row = Array.from(
        card.querySelectorAll<HTMLElement>("[data-reorder-row]"),
      ).find((r) => r.dataset.id === id)
      const el = row?.querySelector<HTMLElement>(input ? "input" : "button")
      if (el instanceof HTMLInputElement) el.select()
      el?.focus()
    })
  }
  function edit(id: string, text: string) {
    if (!items().some((x) => x.id === id)) return
    ask(undefined)
    setEdit(id)
    write(text)
    focus(id, true)
  }
  function cancelEdit(id: string) {
    setEdit(undefined)
    focus(id)
  }
  function save(id: string) {
    const text = draft().trim()
    if (!text || !items().some((x) => x.id === id)) return
    void sort.run(
      () => update(id, text),
      () => {
        if (editing() === id) cancelEdit(id)
      },
    )
  }
  return { editing, draft, write, confirm, ask, focus, edit, cancelEdit, save }
}
