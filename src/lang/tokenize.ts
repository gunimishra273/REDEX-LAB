import { SyntaxError_ } from './errors'

export type TokenKind =
  | 'number'
  | 'ident'
  | 'let'
  | 'in'
  | 'if'
  | 'then'
  | 'else'
  | 'true'
  | 'false'
  | 'lambda'
  | 'arrow'
  | 'equals'
  | 'op'
  | 'lparen'
  | 'rparen'
  | 'lbracket'
  | 'rbracket'
  | 'comma'
  | 'eof'

export type Token = {
  kind: TokenKind
  value: string
  line: number
  column: number
  index: number
}

const KEYWORDS: Record<string, TokenKind> = {
  let: 'let',
  in: 'in',
  if: 'if',
  then: 'then',
  else: 'else',
  True: 'true',
  False: 'false',
}

const TWO_CHAR_OPS = ['==', '/=', '<=', '>=', '->']
const ONE_CHAR_OPS = ['+', '-', '*', '/', '<', '>']

export function tokenize(source: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  let line = 1
  let column = 1

  const peek = (n = 0): string => source[i + n] ?? ''
  const advance = (): string => {
    const ch = source[i] ?? ''
    i += 1
    if (ch === '\n') {
      line += 1
      column = 1
    } else {
      column += 1
    }
    return ch
  }

  while (i < source.length) {
    const ch = peek()
    const startLine = line
    const startCol = column
    const startIndex = i

    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      advance()
      continue
    }

    if (ch === '-' && peek(1) === '-') {
      while (i < source.length && peek() !== '\n') advance()
      continue
    }

    if (isDigit(ch) || (ch === '.' && isDigit(peek(1)))) {
      let value = ''
      while (isDigit(peek())) value += advance()
      if (peek() === '.') {
        value += advance()
        if (!isDigit(peek())) {
          throw new SyntaxError_('Expected digit after decimal point', startLine, startCol)
        }
        while (isDigit(peek())) value += advance()
      }
      tokens.push({
        kind: 'number',
        value,
        line: startLine,
        column: startCol,
        index: startIndex,
      })
      continue
    }

    if (isIdentStart(ch)) {
      let value = ''
      while (isIdentPart(peek())) value += advance()
      const kind = KEYWORDS[value] ?? 'ident'
      tokens.push({
        kind,
        value,
        line: startLine,
        column: startCol,
        index: startIndex,
      })
      continue
    }

    if (ch === '\\') {
      advance()
      tokens.push({
        kind: 'lambda',
        value: '\\',
        line: startLine,
        column: startCol,
        index: startIndex,
      })
      continue
    }

    const two = ch + peek(1)
    if (TWO_CHAR_OPS.includes(two)) {
      advance()
      advance()
      if (two === '->') {
        tokens.push({
          kind: 'arrow',
          value: two,
          line: startLine,
          column: startCol,
          index: startIndex,
        })
      } else {
        tokens.push({
          kind: 'op',
          value: two,
          line: startLine,
          column: startCol,
          index: startIndex,
        })
      }
      continue
    }

    if (ONE_CHAR_OPS.includes(ch)) {
      advance()
      tokens.push({
        kind: 'op',
        value: ch,
        line: startLine,
        column: startCol,
        index: startIndex,
      })
      continue
    }

    if (ch === '=') {
      advance()
      tokens.push({
        kind: 'equals',
        value: '=',
        line: startLine,
        column: startCol,
        index: startIndex,
      })
      continue
    }

    const singles: Record<string, TokenKind> = {
      '(': 'lparen',
      ')': 'rparen',
      '[': 'lbracket',
      ']': 'rbracket',
      ',': 'comma',
    }
    if (ch in singles) {
      advance()
      tokens.push({
        kind: singles[ch]!,
        value: ch,
        line: startLine,
        column: startCol,
        index: startIndex,
      })
      continue
    }

    throw new SyntaxError_(`Unexpected character ${JSON.stringify(ch)}`, startLine, startCol)
  }

  tokens.push({
    kind: 'eof',
    value: '',
    line,
    column,
    index: i,
  })
  return tokens
}

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9'
}

function isIdentStart(ch: string): boolean {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_'
}

function isIdentPart(ch: string): boolean {
  return isIdentStart(ch) || isDigit(ch) || ch === "'"
}
