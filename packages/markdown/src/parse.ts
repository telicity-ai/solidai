import { Lexer, type Token, type TokensList } from "marked"

const limit = new RangeError("Markdown nesting limit")

class BoundedLexer extends Lexer {
  private depth = 0

  override blockTokens(
    src: string,
    tokens?: TokensList,
    clipped?: boolean,
  ): TokensList
  override blockTokens(
    src: string,
    tokens?: Token[],
    clipped?: boolean,
  ): Token[]
  override blockTokens(src: string, tokens?: Token[], clipped?: boolean) {
    if (++this.depth > 48) throw limit
    const result = super.blockTokens(src, tokens, clipped)
    this.depth--
    return result
  }

  override inlineTokens(src: string, tokens?: Token[]) {
    if (++this.depth > 48) throw limit
    const result = super.inlineTokens(src, tokens)
    this.depth--
    return result
  }
}

export function createParser() {
  let previous: Token[] = []
  let prefix = ""
  let count = 0

  return (text: string): Token[] => {
    const source = text.replace(/\r\n?/g, "\n")
    if (!source.startsWith(prefix)) count = 0
    let offset = count ? prefix.length : 0
    let tokens: TokensList
    try {
      tokens = new BoundedLexer().lex(source.slice(offset))
      // A new definition can resolve references anywhere in the prefix.
      if (offset && Object.keys(tokens.links).length) {
        count = offset = 0
        tokens = new BoundedLexer().lex(source)
      }
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      count = 0
      previous = [{ type: "text", raw: source, text: source }]
      return previous
    }
    const next = previous.slice(0, count)
    // Only cut after a paragraph and a blank line. Lists and indented
    // code may continue across blank lines. HTML can carry inline state.
    let canCut = !Object.keys(tokens.links).length
    for (const token of tokens) {
      canCut &&=
        source.startsWith(token.raw, offset) && !token.raw.includes("<")
      offset += token.raw.length
      if (token.type === "space") {
        if (
          canCut &&
          token.raw.includes("\n\n") &&
          next.at(-1)?.type === "paragraph"
        ) {
          count = next.length
          prefix = source.slice(
            0,
            offset - token.raw.length + token.raw.lastIndexOf("\n") + 1,
          )
        }
        continue
      }
      const old = previous[next.length]
      const same =
        old?.type === token.type &&
        old.raw === token.raw &&
        JSON.stringify(old) === JSON.stringify(token)
      next.push(same ? old : token)
    }
    previous = next
    return next
  }
}
