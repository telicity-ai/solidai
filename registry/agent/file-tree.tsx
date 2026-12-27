import type { FileChange } from "@solidual/core"
import type { ClassValue } from "clsx"
import { ChevronRight, File, Folder } from "lucide"
import { createMemo, For, omit, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { createTree, type TreeNode, type TreeProps } from "~/registry/lib/tree"
import { Icon } from "~/registry/ui/icon"

export type FileTreeProps = TreeProps & {
  files: readonly FileChange[]
  labels?: Partial<Record<FileChange["status"], string>>
}
type Entry = TreeNode<{ path: string; file?: FileChange }>
class Directory {
  folders = new Map<string, Directory>()
  files = new Map<string, FileChange>()
  entries(prefix = ""): Entry[] {
    const entries: Entry[] = []
    for (let [label, dir] of this.folders) {
      while (!dir.files.size && dir.folders.size === 1) {
        const child = dir.folders.entries().next().value
        if (!child) break
        label += (label.endsWith("/") ? "" : "/") + child[0]
        dir = child[1]
      }
      const path = prefix + label
      entries.push({
        key: `folder:${path}`,
        label,
        data: { path },
        children: dir.entries(path.endsWith("/") ? path : `${path}/`),
      })
    }
    for (const [label, file] of this.files) {
      const path = prefix + label
      entries.push({
        key: `file:${path}`,
        label,
        value: file.path,
        data: { path: file.path, file },
      })
    }
    return entries.sort(
      (a, b) =>
        Number(!!a.data.file) - Number(!!b.data.file) ||
        (a.label < b.label ? -1 : a.label > b.label ? 1 : 0),
    )
  }
}
function paths(files: readonly FileChange[]) {
  const root = new Directory()
  for (const file of files) {
    const path = file.path.replaceAll("\\", "/")
    const parts = path.split("/").filter(Boolean)
    const name = parts.pop()
    if (!name) continue
    if (path.startsWith("/")) parts.unshift(path.startsWith("//") ? "//" : "/")
    let dir = root
    for (const part of parts) {
      let next = dir.folders.get(part)
      if (!next) {
        next = new Directory()
        dir.folders.set(part, next)
      }
      dir = next
    }
    dir.files.set(name, file)
  }
  return root.entries()
}
const counts = (file: FileChange) =>
  [file.added && `+${file.added}`, file.removed && `−${file.removed}`]
    .filter(Boolean)
    .join(" ")
export function FileTree(p: FileTreeProps) {
  const tree = createTree(p, () => paths(p.files))
  return (
    <div
      data-slot="file-tree"
      role="tree"
      aria-label="Files"
      tabindex="0"
      aria-activedescendant={tree.activeId()}
      class={cn(
        "group/tree min-w-0 rounded-card bg-card p-4 text-sm text-card-foreground shadow-card focus-visible:outline-none empty:focus-visible:outline-2 empty:focus-visible:outline-offset-2 empty:focus-visible:outline-foreground",
        p.class as ClassValue,
      )}
      {...omit(
        p,
        "class",
        "files",
        "labels",
        "value",
        "defaultValue",
        "onValueChange",
        "errorLabel",
        "onKeyDown",
        "onClick",
        "onFocus",
        "onCompositionEnd",
      )}
      {...tree.events}
    >
      <For each={tree.rows()} keyed={(r) => r.key}>
        {(row, index) => {
          const file = () => row().data.file
          const status = () => file()?.status
          const extension = createMemo(() => {
            const label = row().label,
              i = label.lastIndexOf(".")
            return file() && i > 0 ? label.slice(i) : ""
          })
          return (
            <div
              {...tree.item(row(), index())}
              data-active={tree.active(index()) ? "true" : undefined}
              data-slot="file-node"
              data-status={status()}
              title={row().data.path}
            >
              <Show when={row().level > 1}>
                <span
                  aria-hidden="true"
                  class="absolute inset-y-0 -ml-1 border-l border-border"
                />
              </Show>
              <span class="flex size-4 shrink-0 items-center justify-center">
                <Show when={!file()}>
                  <Icon
                    icon={ChevronRight}
                    class={cn("size-3", tree.expanded(row()) && "rotate-90")}
                  />
                </Show>
              </span>
              <Icon
                icon={file() ? File : Folder}
                class="text-muted-foreground"
              />
              <span class="min-w-0 flex-1">
                <span
                  class={cn("flex", status() === "deleted" && "line-through")}
                >
                  <span class="truncate">
                    {row().label.slice(
                      0,
                      row().label.length - extension().length,
                    )}
                  </span>
                  <span class="max-w-1/2 shrink-0 truncate">{extension()}</span>
                </span>
                <Show when={status() === "renamed" && file()?.from}>
                  <span class="block text-[13px] text-muted-foreground group-hover/row:text-foreground group-aria-selected/row:text-foreground wrap-anywhere">
                    {file()?.from} → {row().data.path}
                  </span>
                </Show>
                <Show when={tree.error(row().key)}>
                  <span role="alert" class="wrap-anywhere">
                    {p.errorLabel ?? "Could not select. Try again."}
                  </span>
                </Show>
              </span>
              <Show when={file()}>
                {(f) => (
                  <span class="max-w-1/2 text-right text-[13px] text-muted-foreground group-hover/row:text-foreground group-aria-selected/row:text-foreground tabular-nums wrap-anywhere">
                    <span
                      class={cn(
                        status() === "modified" && counts(f()) && "sr-only",
                      )}
                    >
                      {p.labels?.[f().status] ??
                        f().status.charAt(0).toUpperCase() +
                          f().status.slice(1)}
                    </span>{" "}
                    {counts(f())}
                  </span>
                )}
              </Show>
            </div>
          )
        }}
      </For>
    </div>
  )
}
