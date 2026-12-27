async function createEngine() {
  const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] =
    await Promise.all([import("shiki/core"), import("shiki/engine/javascript")])
  // Grammar scopes select an ink, never a signal color.
  return createHighlighterCore({
    engine: createJavaScriptRegexEngine(),
    langs: [],
    themes: [
      {
        name: "ink",
        type: "light",
        colors: {},
        settings: [
          {
            scope: ["comment", "keyword", "storage", "punctuation"],
            settings: { fontStyle: "italic" },
          },
        ],
      },
    ],
  })
}
let engine: ReturnType<typeof createEngine> | undefined
export async function highlight(code: string, name: string) {
  const lang = name.toLowerCase()
  const { bundledLanguages } = await import("shiki/langs")
  if (!Object.hasOwn(bundledLanguages, lang))
    return code.split("\n").map((content) => [{ content }])
  // Forget a failed load, so the next block tries again.
  engine ??= createEngine().catch((error) => {
    engine = undefined
    throw error
  })
  const highlighter = await engine
  if (!highlighter.getLoadedLanguages().includes(lang))
    await highlighter.loadLanguage(
      bundledLanguages[lang as keyof typeof bundledLanguages],
    )
  return highlighter
    .codeToTokensBase(code, { lang, theme: "ink" })
    .map((line) =>
      line.map((token) => ({
        content: token.content,
        muted: token.fontStyle === 1,
      })),
    )
}
