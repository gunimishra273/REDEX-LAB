import { BINOP_SYMBOL, type BinOp, type Expr, type PrimName } from './ast'

const PREC = {
  let: 0,
  lam: 0,
  iff: 0,
  cmp: 1,
  add: 2,
  mul: 3,
  cons: 4,
  app: 5,
  atom: 6,
} as const

const BINOP_PREC: Record<BinOp, number> = {
  eq: PREC.cmp,
  neq: PREC.cmp,
  lt: PREC.cmp,
  gt: PREC.cmp,
  le: PREC.cmp,
  ge: PREC.cmp,
  add: PREC.add,
  sub: PREC.add,
  mul: PREC.mul,
  div: PREC.mul,
}

const PRIM_SYMBOL: Partial<Record<PrimName, string>> = {
  ...BINOP_SYMBOL,
  neg: '-',
  map: 'map',
  fold: 'fold',
  filter: 'filter',
}

export function pretty(expr: Expr): string {
  return show(expr, 0)
}

export function prettySegments(
  expr: Expr,
  highlightId: number | null,
): { text: string; highlight: boolean }[] {
  const text = pretty(expr)
  if (highlightId == null) return [{ text, highlight: false }]
  const marked = showMarked(expr, 0, highlightId)
  const parts = marked.split(/«|»/)
  const segments: { text: string; highlight: boolean }[] = []
  let highlight = false
  for (const part of parts) {
    if (part) segments.push({ text: part, highlight })
    highlight = !highlight
  }
  if (segments.length === 0) return [{ text, highlight: false }]
  return segments
}

function show(expr: Expr, prec: number, markId?: number): string {
  const inner = showUnmarked(expr, prec, markId)
  if (markId != null && expr.id === markId) return `«${inner}»`
  return inner
}

function showMarked(expr: Expr, prec: number, markId: number): string {
  return show(expr, prec, markId)
}

function showUnmarked(expr: Expr, prec: number, markId?: number): string {
  const wrap = (text: string, nodePrec: number): string =>
    nodePrec < prec ? `(${text})` : text

  switch (expr.kind) {
    case 'Num':
      return Object.is(expr.value, -0) ? '-0' : formatNum(expr.value)
    case 'Bool':
      return expr.value ? 'True' : 'False'
    case 'Var':
      return expr.name
    case 'List':
      return `[${expr.items.map((item) => show(item, 0, markId)).join(', ')}]`
    case 'Cons':
      return wrap(
        `${show(expr.head, PREC.cons + 1, markId)} : ${show(expr.tail, PREC.cons, markId)}`,
        PREC.cons,
      )
    case 'BinOp':
      return wrap(
        `${show(expr.left, BINOP_PREC[expr.op] + 1, markId)} ${BINOP_SYMBOL[expr.op]} ${show(expr.right, BINOP_PREC[expr.op] + 1, markId)}`,
        BINOP_PREC[expr.op],
      )
    case 'Let':
      return wrap(
        `let ${expr.name} = ${show(expr.value, 0, markId)} in ${show(expr.body, 0, markId)}`,
        PREC.let,
      )
    case 'Lambda':
      return wrap(
        `\\${collectParams(expr).join(' ')} -> ${show(lambdaBody(expr), 0, markId)}`,
        PREC.lam,
      )
    case 'App':
      return wrap(
        `${show(expr.fn, PREC.app, markId)} ${show(expr.arg, PREC.app + 1, markId)}`,
        PREC.app,
      )
    case 'Prim': {
      const name = PRIM_SYMBOL[expr.name] ?? expr.name
      const shown =
        expr.name === 'map' || expr.name === 'fold' || expr.name === 'filter'
          ? name
          : `(${name})`
      if (expr.args.length === 0) return shown
      const bits = [shown, ...expr.args.map((arg) => show(arg, PREC.app + 1, markId))]
      return wrap(bits.join(' '), PREC.app)
    }
    case 'If':
      return wrap(
        `if ${show(expr.cond, 0, markId)} then ${show(expr.then, 0, markId)} else ${show(expr.else, 0, markId)}`,
        PREC.iff,
      )
  }
}

function formatNum(value: number): string {
  if (Number.isInteger(value)) return String(value)
  return String(value)
}

function collectParams(expr: Expr): string[] {
  const params: string[] = []
  let current = expr
  while (current.kind === 'Lambda') {
    params.push(current.param)
    current = current.body
  }
  return params
}

function lambdaBody(expr: Expr): Expr {
  let current = expr
  while (current.kind === 'Lambda') current = current.body
  return current
}

export function prettyOp(op: BinOp | PrimName): string {
  return PRIM_SYMBOL[op] ?? op
}
