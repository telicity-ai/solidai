/** Observe the content too: a fixed height viewport won't resize as text arrives. */
export function stickToBottom(view: HTMLElement) {
  let following = true
  const scroll = () => {
    following = view.scrollHeight - view.clientHeight - view.scrollTop <= 2
  }
  const follow = () => {
    if (following) view.scrollTop = view.scrollHeight
  }
  // A rolling log can replace a line without changing height.
  const mutations = new MutationObserver(follow)
  mutations.observe(view, {
    childList: true,
    subtree: true,
    characterData: true,
  })
  const resize =
    typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(follow)
  resize?.observe(view)
  if (view.firstElementChild) resize?.observe(view.firstElementChild)
  view.addEventListener("scroll", scroll)
  follow()
  return () => {
    mutations.disconnect()
    resize?.disconnect()
    view.removeEventListener("scroll", scroll)
  }
}
