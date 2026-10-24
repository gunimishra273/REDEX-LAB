import { pretty } from './pretty'
import type { Expr } from './ast'

export type MapCellState = 'done' | 'active' | 'pending'

export type MapViz = {
  kind: 'map'
  fn: string
  cells: { label: string; state: MapCellState }[]
  done: string[]
  active: string | null
  remaining: string[]
}

export type FoldUpdate = {
  element: string
  acc: string
}

export type FoldViz = {
  kind: 'fold'
  fn: string
  acc: string
  remaining: string[]
  activeElement: string | null
  combining: boolean
}

export type ListViz = {
  kind: 'list'
  items: string[]
}

export type ValueViz = {
  kind: 'value'
  pretty: string
}

export type VizState = MapViz | FoldViz | ListViz | ValueViz | { kind: 'none' }

export function extractViz(expr: Expr): VizState {
  const fold = viewFold(expr)
  if (fold) return fold
  const mapped = viewMap(expr)
  if (mapped) return mapped
  if (expr.kind === 'List') {
    return { kind: 'list', items: expr.items.map(pretty) }
  }
  if (isAtomicValue(expr)) {
    return { kind: 'value', pretty: pretty(expr) }
  }
  return { kind: 'none' }
}

function isAtomicValue(expr: Expr): boolean {
  return expr.kind === 'Num' || expr.kind === 'Bool' || expr.kind === 'Lambda'
}

type ConsPeel = {
  done: Expr[]
  active: Expr | null
  rest: Expr
}

function peelCons(expr: Expr): ConsPeel {
  const done: Expr[] = []
  let rest = expr
  while (rest.kind === 'Cons') {
    const valueLike =
      rest.head.kind === 'Num' ||
      rest.head.kind === 'Bool' ||
      rest.head.kind === 'List' ||
      rest.head.kind === 'Lambda'
    if (valueLike) {
      done.push(rest.head)
      rest = rest.tail
      continue
    }
    return { done, active: rest.head, rest: rest.tail }
  }
  return { done, active: null, rest }
}

function matchMap(expr: Expr): { fn: Expr; list: Expr[] } | null {
  if (expr.kind !== 'App') return null
  const fnApp = expr.fn
  if (fnApp.kind !== 'App') return null
  if (!isPrimNamed(fnApp.fn, 'map')) return null
  if (expr.arg.kind !== 'List') return null
  return { fn: fnApp.arg, list: expr.arg.items }
}

function matchFold(expr: Expr): { fn: Expr; acc: Expr; list: Expr[] } | null {
  if (expr.kind !== 'App') return null
  if (expr.arg.kind !== 'List') return null
  const mid = expr.fn
  if (mid.kind !== 'App') return null
  const inner = mid.fn
  if (inner.kind !== 'App') return null
  if (!isPrimNamed(inner.fn, 'fold')) return null
  return { fn: inner.arg, acc: mid.arg, list: expr.arg.items }
}

function isPrimNamed(expr: Expr, name: 'map' | 'fold' | 'filter'): boolean {
  return expr.kind === 'Prim' && expr.name === name && expr.args.length === 0
}

function viewMap(expr: Expr): MapViz | null {
  const direct = matchMap(expr)
  if (direct) {
    const remaining = direct.list.map(pretty)
    return {
      kind: 'map',
      fn: pretty(direct.fn),
      cells: remaining.map((label) => ({ label, state: 'pending' })),
      done: [],
      active: null,
      remaining,
    }
  }

  const peeled = peelCons(expr)
  const mapped = matchMap(peeled.rest)
  if (!mapped && peeled.done.length === 0 && !peeled.active) return null
  if (!mapped && expr.kind !== 'Cons') return null

  const remaining = mapped ? mapped.list.map(pretty) : []
  const done = peeled.done.map(pretty)
  const active = peeled.active ? pretty(peeled.active) : null
  const cells: MapViz['cells'] = [
    ...done.map((label) => ({ label, state: 'done' as const })),
    ...(active ? [{ label: active, state: 'active' as const }] : []),
    ...remaining.map((label) => ({ label, state: 'pending' as const })),
  ]
  if (cells.length === 0) return null
  return {
    kind: 'map',
    fn: mapped ? pretty(mapped.fn) : '',
    cells,
    done,
    active,
    remaining,
  }
}

function viewFold(expr: Expr): FoldViz | null {
  const matched = matchFold(expr)
  if (!matched) return null
  const combining =
    matched.acc.kind === 'App' ||
    matched.acc.kind === 'BinOp' ||
    matched.acc.kind === 'Let'
  return {
    kind: 'fold',
    fn: pretty(matched.fn),
    acc: pretty(matched.acc),
    remaining: matched.list.map(pretty),
    activeElement: combining ? null : (matched.list[0] ? pretty(matched.list[0]) : null),
    combining,
  }
}
