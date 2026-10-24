import {
  app,
  binOp,
  bool,
  cons,
  freeVars,
  iff,
  lambda,
  lett,
  list,
  num,
  prim,
  varr,
  type Expr,
} from './ast'

let renameCount = 0

export function resetRename(): void {
  renameCount = 0
}

function freshName(base: string): string {
  renameCount += 1
  return `${base}_${renameCount}`
}

export function substitute(name: string, value: Expr, expr: Expr): Expr {
  switch (expr.kind) {
    case 'Num':
      return num(expr.value)
    case 'Bool':
      return bool(expr.value)
    case 'Var':
      return expr.name === name ? cloneExpr(value) : varr(expr.name)
    case 'List':
      return list(expr.items.map((item) => substitute(name, value, item)))
    case 'Cons':
      return cons(substitute(name, value, expr.head), substitute(name, value, expr.tail))
    case 'BinOp':
      return binOp(expr.op, substitute(name, value, expr.left), substitute(name, value, expr.right))
    case 'Prim':
      return prim(
        expr.name,
        expr.args.map((arg) => substitute(name, value, arg)),
      )
    case 'App':
      return app(substitute(name, value, expr.fn), substitute(name, value, expr.arg))
    case 'If':
      return iff(
        substitute(name, value, expr.cond),
        substitute(name, value, expr.then),
        substitute(name, value, expr.else),
      )
    case 'Let': {
      const nextValue = substitute(name, value, expr.value)
      if (expr.name === name) return lett(expr.name, nextValue, cloneExpr(expr.body))
      if (freeVars(value).has(expr.name)) {
        const renamed = freshName(expr.name)
        const renamedBody = substitute(expr.name, varr(renamed), expr.body)
        return lett(renamed, nextValue, substitute(name, value, renamedBody))
      }
      return lett(expr.name, nextValue, substitute(name, value, expr.body))
    }
    case 'Lambda': {
      if (expr.param === name) return lambda(expr.param, cloneExpr(expr.body))
      if (freeVars(value).has(expr.param)) {
        const renamed = freshName(expr.param)
        const renamedBody = substitute(expr.param, varr(renamed), expr.body)
        return lambda(renamed, substitute(name, value, renamedBody))
      }
      return lambda(expr.param, substitute(name, value, expr.body))
    }
  }
}

export function cloneExpr(expr: Expr): Expr {
  switch (expr.kind) {
    case 'Num':
      return num(expr.value)
    case 'Bool':
      return bool(expr.value)
    case 'Var':
      return varr(expr.name)
    case 'List':
      return list(expr.items.map(cloneExpr))
    case 'Cons':
      return cons(cloneExpr(expr.head), cloneExpr(expr.tail))
    case 'BinOp':
      return binOp(expr.op, cloneExpr(expr.left), cloneExpr(expr.right))
    case 'Let':
      return lett(expr.name, cloneExpr(expr.value), cloneExpr(expr.body))
    case 'Lambda':
      return lambda(expr.param, cloneExpr(expr.body))
    case 'App':
      return app(cloneExpr(expr.fn), cloneExpr(expr.arg))
    case 'Prim':
      return prim(expr.name, expr.args.map(cloneExpr))
    case 'If':
      return iff(cloneExpr(expr.cond), cloneExpr(expr.then), cloneExpr(expr.else))
  }
}
