import {
  app,
  binOp,
  bool,
  iff,
  lambda,
  lett,
  list,
  num,
  prim,
  varr,
  SYMBOL_TO_BINOP,
  type Expr,
  type PrimName,
} from './ast'
import { SyntaxError_ } from './errors'
import { resetIds } from './ids'
import { tokenize, type Token, type TokenKind } from './tokenize'

const ATOM_START: TokenKind[] = [
  'number',
  'ident',
  'true',
  'false',
  'lparen',
  'lbracket',
]

const BUILTINS: Record<string, PrimName> = {
  map: 'map',
  fold: 'fold',
  filter: 'filter',
}

export function parse(source: string): Expr {
  resetIds()
  const tokens = tokenize(source)
  const parser = new Parser(tokens)
  const expr = parser.parseExpr()
  parser.expect('eof', 'end of input')
  return expr
}

class Parser {
  private pos = 0
  private readonly tokens: Token[]

  constructor(tokens: Token[]) {
    this.tokens = tokens
  }

  parseExpr(): Expr {
    const tok = this.peek()
    if (tok.kind === 'let') return this.parseLet()
    if (tok.kind === 'lambda') return this.parseLambda()
    if (tok.kind === 'if') return this.parseIf()
    return this.parseCmp()
  }

  private parseLet(): Expr {
    this.expect('let', "'let'")
    const name = this.expect('ident', 'a variable name').value
    this.expect('equals', "'='")
    const value = this.parseExpr()
    this.expect('in', "'in'")
    const body = this.parseExpr()
    return lett(name, value, body)
  }

  private parseLambda(): Expr {
    this.expect('lambda', "'\\'")
    const params: string[] = []
    params.push(this.expect('ident', 'a parameter name').value)
    while (this.peek().kind === 'ident') {
      params.push(this.advance().value)
    }
    this.expect('arrow', "'->'")
    let body = this.parseExpr()
    for (let i = params.length - 1; i >= 0; i -= 1) {
      body = lambda(params[i]!, body)
    }
    return body
  }

  private parseIf(): Expr {
    this.expect('if', "'if'")
    const cond = this.parseExpr()
    this.expect('then', "'then'")
    const then = this.parseExpr()
    this.expect('else', "'else'")
    const elseExpr = this.parseExpr()
    return iff(cond, then, elseExpr)
  }

  private parseCmp(): Expr {
    return this.parseLeftAssoc(this.parseAdd.bind(this), ['==', '/=', '<', '>', '<=', '>='])
  }

  private parseAdd(): Expr {
    return this.parseLeftAssoc(this.parseMul.bind(this), ['+', '-'])
  }

  private parseMul(): Expr {
    return this.parseLeftAssoc(this.parseApp.bind(this), ['*', '/'])
  }

  private parseLeftAssoc(next: () => Expr, ops: string[]): Expr {
    let left = next()
    while (this.peek().kind === 'op' && ops.includes(this.peek().value)) {
      const opTok = this.advance()
      const op = SYMBOL_TO_BINOP[opTok.value]
      if (!op) {
        throw new SyntaxError_(`Unknown operator ${opTok.value}`, opTok.line, opTok.column)
      }
      const right = next()
      left = binOp(op, left, right)
    }
    return left
  }

  private parseApp(): Expr {
    let expr = this.parseAtom()
    while (this.isAtomStart(this.peek()) || this.isUnaryMinus()) {
      expr = app(expr, this.parseAtom())
    }
    return expr
  }

  private parseAtom(): Expr {
    const tok = this.peek()

    if (this.isUnaryMinus()) {
      this.advance()
      const arg = this.parseAtom()
      if (arg.kind === 'Num') return num(-arg.value)
      return app(prim('neg'), arg)
    }

    if (tok.kind === 'number') {
      this.advance()
      return num(Number(tok.value))
    }
    if (tok.kind === 'true') {
      this.advance()
      return bool(true)
    }
    if (tok.kind === 'false') {
      this.advance()
      return bool(false)
    }
    if (tok.kind === 'ident') {
      this.advance()
      const builtin = BUILTINS[tok.value]
      if (builtin) return prim(builtin)
      return varr(tok.value)
    }
    if (tok.kind === 'lparen') {
      this.advance()
      if (this.peek().kind === 'op') {
        const opTok = this.advance()
        const op = SYMBOL_TO_BINOP[opTok.value]
        if (!op) {
          throw new SyntaxError_(`Unknown operator ${opTok.value}`, opTok.line, opTok.column)
        }
        this.expect('rparen', "')'")
        return prim(op)
      }
      const inner = this.parseExpr()
      this.expect('rparen', "')'")
      return inner
    }
    if (tok.kind === 'lbracket') {
      this.advance()
      const items: Expr[] = []
      if (this.peek().kind !== 'rbracket') {
        items.push(this.parseExpr())
        while (this.peek().kind === 'comma') {
          this.advance()
          if (this.peek().kind === 'rbracket') break
          items.push(this.parseExpr())
        }
      }
      this.expect('rbracket', "']'")
      return list(items)
    }

    throw new SyntaxError_(
      `Unexpected ${describe(tok)}. Expected a number, name, list, or '('`,
      tok.line,
      tok.column,
    )
  }

  private isUnaryMinus(): boolean {
    const tok = this.peek()
    if (tok.kind !== 'op' || tok.value !== '-') return false
    if (this.pos === 0) return true
    const prev = this.tokens[this.pos - 1]!
    return (
      prev.kind === 'op' ||
      prev.kind === 'equals' ||
      prev.kind === 'lambda' ||
      prev.kind === 'arrow' ||
      prev.kind === 'let' ||
      prev.kind === 'in' ||
      prev.kind === 'if' ||
      prev.kind === 'then' ||
      prev.kind === 'else' ||
      prev.kind === 'lparen' ||
      prev.kind === 'lbracket' ||
      prev.kind === 'comma'
    )
  }

  private isAtomStart(tok: Token): boolean {
    return ATOM_START.includes(tok.kind)
  }

  peek(): Token {
    return this.tokens[this.pos] ?? this.tokens[this.tokens.length - 1]!
  }

  advance(): Token {
    const tok = this.peek()
    if (tok.kind !== 'eof') this.pos += 1
    return tok
  }

  expect(kind: TokenKind, label: string): Token {
    const tok = this.peek()
    if (tok.kind !== kind) {
      throw new SyntaxError_(`Unexpected ${describe(tok)}. Expected ${label}`, tok.line, tok.column)
    }
    return this.advance()
  }
}

function describe(tok: Token): string {
  if (tok.kind === 'eof') return 'end of input'
  if (tok.value) return `'${tok.value}'`
  return tok.kind
}
