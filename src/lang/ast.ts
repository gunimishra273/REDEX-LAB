import { freshId } from './ids'

export type NodeId = number

export type BinOp =
  | 'add'
  | 'sub'
  | 'mul'
  | 'div'
  | 'eq'
  | 'neq'
  | 'lt'
  | 'gt'
  | 'le'
  | 'ge'

export type PrimName = BinOp | 'neg' | 'map' | 'fold' | 'filter'

export type Expr =
  | { kind: 'Num'; id: NodeId; value: number }
  | { kind: 'Bool'; id: NodeId; value: boolean }
  | { kind: 'Var'; id: NodeId; name: string }
  | { kind: 'List'; id: NodeId; items: Expr[] }
  | { kind: 'Cons'; id: NodeId; head: Expr; tail: Expr }
  | { kind: 'BinOp'; id: NodeId; op: BinOp; left: Expr; right: Expr }
  | { kind: 'Let'; id: NodeId; name: string; value: Expr; body: Expr }
  | { kind: 'Lambda'; id: NodeId; param: string; body: Expr }
  | { kind: 'App'; id: NodeId; fn: Expr; arg: Expr }
  | { kind: 'Prim'; id: NodeId; name: PrimName; arity: number; args: Expr[] }
  | { kind: 'If'; id: NodeId; cond: Expr; then: Expr; else: Expr }

export type LangError = {
  kind: 'syntax' | 'eval'
  message: string
  line?: number
  column?: number
}

export const BINOP_SYMBOL: Record<BinOp, string> = {
  add: '+',
  sub: '-',
  mul: '*',
  div: '/',
  eq: '==',
  neq: '/=',
  lt: '<',
  gt: '>',
  le: '<=',
  ge: '>=',
}

export const SYMBOL_TO_BINOP: Record<string, BinOp> = {
  '+': 'add',
  '-': 'sub',
  '*': 'mul',
  '/': 'div',
  '==': 'eq',
  '/=': 'neq',
  '<': 'lt',
  '>': 'gt',
  '<=': 'le',
  '>=': 'ge',
}

export const PRIM_ARITY: Record<PrimName, number> = {
  add: 2,
  sub: 2,
  mul: 2,
  div: 2,
  eq: 2,
  neq: 2,
  lt: 2,
  gt: 2,
  le: 2,
  ge: 2,
  neg: 1,
  map: 2,
  fold: 3,
  filter: 2,
}

export function num(value: number): Expr {
  return { kind: 'Num', id: freshId(), value }
}

export function bool(value: boolean): Expr {
  return { kind: 'Bool', id: freshId(), value }
}

export function varr(name: string): Expr {
  return { kind: 'Var', id: freshId(), name }
}

export function list(items: Expr[]): Expr {
  return { kind: 'List', id: freshId(), items }
}

export function cons(head: Expr, tail: Expr): Expr {
  return { kind: 'Cons', id: freshId(), head, tail }
}

export function binOp(op: BinOp, left: Expr, right: Expr): Expr {
  return { kind: 'BinOp', id: freshId(), op, left, right }
}

export function lett(name: string, value: Expr, body: Expr): Expr {
  return { kind: 'Let', id: freshId(), name, value, body }
}

export function lambda(param: string, body: Expr): Expr {
  return { kind: 'Lambda', id: freshId(), param, body }
}

export function app(fn: Expr, arg: Expr): Expr {
  return { kind: 'App', id: freshId(), fn, arg }
}

export function prim(name: PrimName, args: Expr[] = []): Expr {
  return { kind: 'Prim', id: freshId(), name, arity: PRIM_ARITY[name], args }
}

export function iff(cond: Expr, then: Expr, elseExpr: Expr): Expr {
  return { kind: 'If', id: freshId(), cond, then, else: elseExpr }
}

export function isValue(expr: Expr): boolean {
  switch (expr.kind) {
    case 'Num':
    case 'Bool':
    case 'Lambda':
      return true
    case 'Prim':
      return expr.args.length < expr.arity && expr.args.every(isValue)
    case 'List':
      return expr.items.every(isValue)
    case 'Cons':
    case 'Var':
    case 'BinOp':
    case 'Let':
    case 'App':
    case 'If':
      return false
  }
}

export function freeVars(expr: Expr): Set<string> {
  const out = new Set<string>()
  collectFree(expr, new Set(), out)
  return out
}

function collectFree(expr: Expr, bound: Set<string>, out: Set<string>): void {
  switch (expr.kind) {
    case 'Num':
    case 'Bool':
    case 'Prim':
      if (expr.kind === 'Prim') {
        for (const arg of expr.args) collectFree(arg, bound, out)
      }
      return
    case 'Var':
      if (!bound.has(expr.name)) out.add(expr.name)
      return
    case 'List':
      for (const item of expr.items) collectFree(item, bound, out)
      return
    case 'Cons':
      collectFree(expr.head, bound, out)
      collectFree(expr.tail, bound, out)
      return
    case 'BinOp':
      collectFree(expr.left, bound, out)
      collectFree(expr.right, bound, out)
      return
    case 'Let': {
      collectFree(expr.value, bound, out)
      const next = new Set(bound)
      next.add(expr.name)
      collectFree(expr.body, next, out)
      return
    }
    case 'Lambda': {
      const next = new Set(bound)
      next.add(expr.param)
      collectFree(expr.body, next, out)
      return
    }
    case 'App':
      collectFree(expr.fn, bound, out)
      collectFree(expr.arg, bound, out)
      return
    case 'If':
      collectFree(expr.cond, bound, out)
      collectFree(expr.then, bound, out)
      collectFree(expr.else, bound, out)
      return
  }
}
