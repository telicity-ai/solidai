import type { ComponentProps } from "@solidjs/web"
import {
  type Accessor,
  createEffect,
  createMemo,
  createProjection,
  createSignal,
  createUniqueId,
  untrack,
} from "solid-js"

export interface SelectionProps {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void | Promise<void>
  errorLabel?: string
}

export interface Choice {
  key: string
  value?: string
}

// Track the occurrence as well as the public value. Two agents can share a local id.
export function createSelection(
  p: SelectionProps,
  choices: Accessor<readonly Choice[]>,
) {
  const [local, setLocal] = createSignal<Choice>()
  const [error, setError] = createSignal<string>()
  let pending: Choice | undefined
  const selected = createMemo(() => {
    const value = p.value ?? local()?.value ?? p.defaultValue
    if (value === undefined) return
    const match = local()
    return (
      (match?.value === value &&
        choices().find((c) => c.key === match.key && c.value === value)) ||
      choices().find((c) => c.value === value)
    )
  })
  createEffect(choices, (list) =>
    untrack(() => {
      if (
        pending &&
        !list.some((c) => c.key === pending?.key && c.value === pending?.value)
      )
        pending = undefined
      if (error() !== undefined && !list.some((c) => c.key === error()))
        setError(undefined)
      if (local() && !list.some((c) => c.key === local()?.key))
        setLocal(undefined)
    }),
  )
  async function choose(choice: Choice) {
    if (choice.value === undefined || pending?.key === choice.key) return
    const request = { key: choice.key, value: choice.value }
    pending = request
    setError(undefined)
    try {
      const result = p.onValueChange?.(choice.value)
      if (result) await result
      if (pending === request) setLocal(request)
    } catch {
      if (pending === request) setError(choice.key)
    } finally {
      if (pending === request) pending = undefined
    }
  }
  return { selected, choose, error }
}

export interface TreeNode<T> extends Choice {
  label: string
  data: T
  children?: TreeNode<T>[]
}
export interface TreeRow<T> extends TreeNode<T> {
  parent?: TreeRow<T>
  level: number
  position: number
  size: number
}
export function flattenTree<T>(nodes: readonly TreeNode<T>[]) {
  const rows: TreeRow<T>[] = []
  function visit(list: readonly TreeNode<T>[], parent?: TreeRow<T>) {
    list.forEach((node, index) => {
      const row = {
        ...node,
        parent,
        level: (parent?.level ?? 0) + 1,
        position: index + 1,
        size: list.length,
      }
      rows.push(row)
      if (node.children) visit(node.children, row)
    })
  }
  visit(nodes)
  return rows
}
export type TreeProps = Omit<ComponentProps<"div">, "children"> & SelectionProps

export function createTree<T>(
  p: TreeProps,
  nodes: Accessor<readonly TreeNode<T>[]>,
) {
  const prefix = createUniqueId()
  const all = createMemo(() => flattenTree(nodes()))
  const selection = createSelection(p, all)
  const [closed, setClosed] = createSignal(new Set<string>())
  const [cursor, setCursor] = createSignal<string>()
  const visible = createMemo(() => {
    const hidden = new Set<string>()
    const rows = all().filter((row) => {
      const skip = row.parent && hidden.has(row.parent.key)
      if (skip || closed().has(row.key)) hidden.add(row.key)
      return !skip
    })
    return { rows, index: new Map(rows.map((r, i) => [r.key, i])) }
  })
  const rows = () => visible().rows
  const active = createMemo(() => {
    const key = cursor()
    const index = key === undefined ? undefined : visible().index.get(key)
    if (index !== undefined) return index
    let row = selection.selected() as TreeRow<T> | undefined
    while (row && !visible().index.has(row.key)) row = row.parent
    return row ? (visible().index.get(row.key) ?? 0) : 0
  })
  createEffect(all, (list) =>
    untrack(() => {
      const keys = new Set(list.map((r) => r.key))
      if (!keys.has(cursor() ?? "")) setCursor(undefined)
      if ([...closed()].some((k) => !keys.has(k)))
        setClosed(new Set([...closed()].filter((k) => keys.has(k))))
    }),
  )
  // Project sparse flags so a key press only invalidates the old and new rows.
  const flags = createProjection(
    () => {
      const values: Record<string, boolean> = { [`active:${active()}`]: true }
      const selected = selection.selected()
      if (selected) values[`selected:${selected.key}`] = true
      const error = selection.error()
      if (error !== undefined) values[`error:${error}`] = true
      return values
    },
    {} as Record<string, boolean>,
  )
  const collapsed = createProjection(
    () => Object.fromEntries([...closed()].map((k) => [`closed:${k}`, true])),
    {} as Record<string, boolean>,
  )
  const expanded = (row: TreeRow<T>) =>
    row.children?.length ? !collapsed[`closed:${row.key}`] : undefined
  function toggle(row: TreeRow<T>) {
    const next = new Set(closed())
    if (!next.delete(row.key)) next.add(row.key)
    setClosed(next)
  }
  const id = (index: number) => `${prefix}-node-${index}`
  function move(root: HTMLElement, index: number) {
    const row = rows()[index]
    if (!row) return
    setCursor(row.key)
    root.ownerDocument
      .getElementById(id(index))
      ?.scrollIntoView?.({ block: "nearest" })
  }
  function activate(row: TreeRow<T>, disclose = false) {
    setCursor(row.key)
    if (row.children?.length && (disclose || row.value === undefined))
      toggle(row)
    else void selection.choose(row)
  }
  let search = "",
    last = 0
  function type(root: HTMLElement, text: string) {
    const now = Date.now()
    const letter = text.normalize().toLowerCase()
    const restart = now - last > 700 || search === letter || !search
    search = restart ? letter : search + letter
    last = now
    for (let offset = restart ? 1 : 0; offset <= rows().length; offset++) {
      const index = (active() + offset) % rows().length
      if (rows()[index]?.label.normalize().toLowerCase().startsWith(search)) {
        move(root, index)
        break
      }
    }
  }
  const events: ComponentProps<"div"> = {
    onFocus(e) {
      const handler = p.onFocus
      if (typeof handler === "function") handler(e)
      else if (handler) handler[0](handler[1] as never, e)
      if (!e.defaultPrevented && e.currentTarget.matches(":focus-visible"))
        e.currentTarget.ownerDocument
          .getElementById(id(active()))
          ?.scrollIntoView?.({ block: "nearest" })
    },
    onClick(e) {
      const handler = p.onClick
      if (typeof handler === "function") handler(e)
      else if (handler) handler[0](handler[1] as never, e)
      if (e.defaultPrevented || !(e.target instanceof Element)) return
      const item = e.target.closest('[role="treeitem"]')
      if (!item) return
      const row = rows()[Number(item.getAttribute("data-index"))]
      if (!row) return
      e.currentTarget.focus({ preventScroll: true })
      activate(row, !!e.target.closest("[data-disclose]"))
    },
    onCompositionEnd(e) {
      const handler = p.onCompositionEnd
      if (typeof handler === "function") handler(e)
      else if (handler) handler[0](handler[1] as never, e)
      if (!e.defaultPrevented && e.data) type(e.currentTarget, e.data)
    },
    onKeyDown(e) {
      const handler = p.onKeyDown
      if (typeof handler === "function") handler(e)
      else if (handler) handler[0](handler[1] as never, e)
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey
      )
        return
      const i = active(),
        row = rows()[i],
        root = e.currentTarget
      if (!row) return
      switch (e.key) {
        case "Home":
          move(root, 0)
          break
        case "End":
          move(root, rows().length - 1)
          break
        case "ArrowUp":
          move(root, i - 1)
          break
        case "ArrowDown":
          move(root, i + 1)
          break
        case "ArrowRight":
          if (expanded(row)) move(root, i + 1)
          else if (row.children?.length) toggle(row)
          break
        case "ArrowLeft":
          if (expanded(row)) toggle(row)
          else if (row.parent)
            move(root, visible().index.get(row.parent.key) ?? 0)
          break
        case "*": {
          const next = new Set(closed())
          for (const sibling of rows())
            if (sibling.parent === row.parent) next.delete(sibling.key)
          setClosed(next)
          break
        }
        case "Enter":
        case " ":
          if (!e.repeat) activate(row)
          break
        default:
          if ([...e.key].length !== 1) return
          type(root, e.key)
          e.preventDefault()
          return
      }
      search = ""
      e.preventDefault()
    },
  }
  function item(row: TreeRow<T>, index: number): ComponentProps<"div"> {
    return {
      id: id(index),
      role: "treeitem",
      "data-index": index,
      "aria-level": row.level,
      "aria-setsize": row.size,
      "aria-posinset": row.position,
      "aria-expanded":
        expanded(row) === undefined
          ? undefined
          : expanded(row)
            ? "true"
            : "false",
      "aria-selected":
        row.value === undefined
          ? undefined
          : flags[`selected:${row.key}`]
            ? "true"
            : "false",

      style: {
        "padding-inline-start": `${Math.min(5, row.level - 1) * 12 + 4}px`,
      },
      class:
        "group/row relative flex min-h-8 min-w-0 pointer-coarse:min-h-11 cursor-pointer items-center gap-2 rounded-md px-1 hover:bg-muted aria-selected:bg-muted group-focus-visible/tree:data-[active=true]:outline-2 group-focus-visible/tree:data-[active=true]:outline-offset-2 group-focus-visible/tree:data-[active=true]:outline-foreground",
    }
  }
  return {
    rows,
    item,
    events,
    expanded,
    error: (key: string) => flags[`error:${key}`],
    active: (index: number) => flags[`active:${index}`],
    activeId: () => (rows().length ? id(active()) : undefined),
  }
}
