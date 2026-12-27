try {
  const mode = localStorage.getItem("theme")
  document.documentElement.classList.toggle(
    "dark",
    mode ? mode === "dark" : matchMedia("(prefers-color-scheme: dark)").matches,
  )
} catch {}
