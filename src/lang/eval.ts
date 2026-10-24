import {
  app,
  bool,
  cons,
  isValue,
  list,
  num,
  prim,
  type BinOp,
  type Expr,
  type NodeId,
  type PrimName,
} from './ast'
import { EvalError_ } from './errors'
import { pretty, prettyOp } from './pretty'
import { cloneExpr, substitute } from './substitute'

export type ReductionRule =
  | 'start'
  | 'arithmetic'
  | 'comparison'
  | 'let-subst'
  | 'beta'
  | 'partial-apply'
  | 'map-nil'
  | 'map-cons'
  | 'fold-nil'
  | 'fold-cons'
  | 'filter-nil'
  | 'filter-cons'
  | 'if-true'
  | 'if-false'
  | 'cons-collapse'
  | 'unary-neg'
  | 'done'

export type StepOutcome = {
  expr: Expr
  rule: ReductionRule
  explanation: string
  redexId: NodeId
  done: boolean
}

type Rewrite = {
  expr: Expr
  rule: ReductionRule
  explanation: string
  redexId: NodeId
}

export function peek(expr: Expr): { rule: ReductionRule; explanation: string; redexId: NodeId } | null {
  if (isValue(expr)) return null
  try {
    const rewrite = findRewrite(expr)
    if (!rewrite) return null
    return { rule: rewrite.rule, explanation: rewrite.explanation, redexId: rewrite.redexId }
  } catch {
    return null
  }
}

export function step(expr: Expr): StepOutcome {
  if (isValue(expr)) {
    return {
      expr: cloneExpr(expr),
      rule: 'done',
      explanation: 'The expression is a value. No further reduction is possible.',
      redexId: expr.id,
      done: true,
    }
  }

  const rewrite = findRewrite(expr)
  if (!rewrite) {
    throw new EvalError_(stuckMessage(expr))
  }
  return { ...rewrite, done: isValue(rewrite.expr) }
}

function findRewrite(expr: Expr): Rewrite | null {
  switch (expr.kind) {
    case 'Num':
    case 'Bool':
    case 'Lambda':
      return null
    case 'Var':
      throw new EvalError_(`Unbound variable '${expr.name}'`)
    case 'Prim':
      return rewriteArgs(expr.args, (args) => prim(expr.name, args))
    case 'List':
      return rewriteItems(expr.items)
    case 'Cons': {
      const headStep = findRewrite(expr.head)
      if (headStep) return mapRewrite(headStep, (head) => cons(head, expr.tail))
      const tailStep = findRewrite(expr.tail)
      if (tailStep) return mapRewrite(tailStep, (tail) => cons(expr.head, tail))
      if (isValue(expr.head) && expr.tail.kind === 'List' && isValue(expr.tail)) {
        return {
          expr: list([expr.head, ...expr.tail.items]),
          rule: 'cons-collapse',
          explanation: `Attach ${pretty(expr.head)} onto the front of ${pretty(expr.tail)}.`,
          redexId: expr.id,
        }
      }
      if (isValue(expr.head) && isValue(expr.tail)) {
        throw new EvalError_(`Cannot cons onto ${pretty(expr.tail)}; expected a list`)
      }
      return null
    }
    case 'BinOp': {
      const leftStep = findRewrite(expr.left)
      if (leftStep) return mapRewrite(leftStep, (left) => ({ ...expr, id: expr.id, left }))
      const rightStep = findRewrite(expr.right)
      if (rightStep) return mapRewrite(rightStep, (right) => ({ ...expr, id: expr.id, right }))
      if (isValue(expr.left) && isValue(expr.right)) {
        return deltaBinOp(expr.op, expr.left, expr.right, expr.id)
      }
      return null
    }
    case 'Let': {
      const valueStep = findRewrite(expr.value)
      if (valueStep) return mapRewrite(valueStep, (value) => ({ ...expr, id: expr.id, value }))
      if (isValue(expr.value)) {
        return {
          expr: substitute(expr.name, expr.value, expr.body),
          rule: 'let-subst',
          explanation: `Substitute ${pretty(expr.value)} for ${expr.name} in the body.`,
          redexId: expr.id,
        }
      }
      return null
    }
    case 'App': {
      const fnStep = findRewrite(expr.fn)
      if (fnStep) return mapRewrite(fnStep, (fn) => app(fn, expr.arg))
      const argStep = findRewrite(expr.arg)
      if (argStep) return mapRewrite(argStep, (arg) => app(expr.fn, arg))
      if (isValue(expr.fn) && isValue(expr.arg)) return applyValue(expr.fn, expr.arg, expr.id)
      return null
    }
    case 'If': {
      const condStep = findRewrite(expr.cond)
      if (condStep) return mapRewrite(condStep, (cond) => iffKeep(expr, cond))
      if (expr.cond.kind === 'Bool') {
        return {
          expr: cloneExpr(expr.cond.value ? expr.then : expr.else),
          rule: expr.cond.value ? 'if-true' : 'if-false',
          explanation: expr.cond.value
            ? 'Condition is True, so take the then-branch.'
            : 'Condition is False, so take the else-branch.',
          redexId: expr.id,
        }
      }
      if (isValue(expr.cond)) {
        throw new EvalError_(`if expects a boolean condition, got ${pretty(expr.cond)}`)
      }
      return null
    }
  }
}

function iffKeep(expr: Extract<Expr, { kind: 'If' }>, cond: Expr): Expr {
  return { kind: 'If', id: expr.id, cond, then: expr.then, else: expr.else }
}

function rewriteItems(items: Expr[]): Rewrite | null {
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]!
    if (isValue(item)) continue
    const inner = findRewrite(item)
    if (!inner) continue
    return mapRewrite(inner, (next) => list(items.map((it, idx) => (idx === i ? next : it))))
  }
  return null
}

function rewriteArgs(args: Expr[], rebuild: (args: Expr[]) => Expr): Rewrite | null {
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]!
    if (isValue(arg)) continue
    const inner = findRewrite(arg)
    if (!inner) continue
    return mapRewrite(inner, (next) => rebuild(args.map((it, idx) => (idx === i ? next : it))))
  }
  return null
}

function mapRewrite(step: Rewrite, rebuild: (expr: Expr) => Expr): Rewrite {
  return { ...step, expr: rebuild(step.expr) }
}

function applyValue(fn: Expr, arg: Expr, redexId: NodeId): Rewrite {
  if (fn.kind === 'Lambda') {
    return {
      expr: substitute(fn.param, arg, fn.body),
      rule: 'beta',
      explanation: `Apply the function by substituting ${pretty(arg)} for ${fn.param}.`,
      redexId,
    }
  }

  if (fn.kind === 'Prim') {
    const args = [...fn.args, arg]
    if (args.length < fn.arity) {
      return {
        expr: prim(fn.name, args),
        rule: 'partial-apply',
        explanation: `Partial application: ${prettyOp(fn.name)} now has ${args.length} of ${fn.arity} arguments.`,
        redexId,
      }
    }
    return deltaPrim(fn.name, args, redexId)
  }

  throw new EvalError_(`Cannot apply ${pretty(fn)} to ${pretty(arg)}`)
}

function deltaPrim(name: PrimName, args: Expr[], redexId: NodeId): Rewrite {
  switch (name) {
    case 'neg': {
      const [x] = args
      if (!x || x.kind !== 'Num') throw new EvalError_(`Unary minus expects a number, got ${x ? pretty(x) : 'nothing'}`)
      return {
        expr: num(-x.value),
        rule: 'unary-neg',
        explanation: `Negate ${pretty(x)}.`,
        redexId,
      }
    }
    case 'map': {
      const [f, xs] = args
      if (!f || !xs) throw new EvalError_('map is missing arguments')
      if (xs.kind !== 'List') throw new EvalError_(`map expects a list, got ${pretty(xs)}`)
      if (xs.items.length === 0) {
        return {
          expr: list([]),
          rule: 'map-nil',
          explanation: 'map of the empty list is the empty list.',
          redexId,
        }
      }
      const [head, ...rest] = xs.items
      return {
        expr: cons(app(cloneExpr(f), cloneExpr(head!)), app(app(prim('map'), cloneExpr(f)), list(rest))),
        rule: 'map-cons',
        explanation: `Apply the mapped function to ${pretty(head!)} and continue with the remaining list.`,
        redexId,
      }
    }
    case 'fold': {
      const [f, acc, xs] = args
      if (!f || !acc || !xs) throw new EvalError_('fold is missing arguments')
      if (xs.kind !== 'List') throw new EvalError_(`fold expects a list, got ${pretty(xs)}`)
      if (xs.items.length === 0) {
        return {
          expr: cloneExpr(acc),
          rule: 'fold-nil',
          explanation: `The list is empty, so fold returns the accumulator ${pretty(acc)}.`,
          redexId,
        }
      }
      const [head, ...rest] = xs.items
      const combined = tryImmediateApply2(f, acc, head!)
      return {
        expr: app(app(app(prim('fold'), cloneExpr(f)), combined), list(rest)),
        rule: 'fold-cons',
        explanation: `Combine accumulator ${pretty(acc)} with ${pretty(head!)} using ${pretty(f)}, then fold the rest.`,
        redexId,
      }
    }
    case 'filter': {
      const [p, xs] = args
      if (!p || !xs) throw new EvalError_('filter is missing arguments')
      if (xs.kind !== 'List') throw new EvalError_(`filter expects a list, got ${pretty(xs)}`)
      if (xs.items.length === 0) {
        return {
          expr: list([]),
          rule: 'filter-nil',
          explanation: 'filter of the empty list is the empty list.',
          redexId,
        }
      }
      const [head, ...rest] = xs.items
      return {
        expr: {
          kind: 'If',
          id: redexId,
          cond: app(cloneExpr(p), cloneExpr(head!)),
          then: cons(cloneExpr(head!), app(app(prim('filter'), cloneExpr(p)), list(rest))),
          else: app(app(prim('filter'), cloneExpr(p)), list(rest)),
        },
        rule: 'filter-cons',
        explanation: `Test ${pretty(head!)} with the predicate; keep it only if the test is True.`,
        redexId,
      }
    }
    default: {
      const [left, right] = args
      if (!left || !right) throw new EvalError_(`${name} is missing arguments`)
      return deltaBinOp(name, left, right, redexId)
    }
  }
}

function tryImmediateApply2(f: Expr, a: Expr, b: Expr): Expr {
  if (
    f.kind === 'Prim' &&
    f.arity === 2 &&
    f.args.length === 0 &&
    a.kind === 'Num' &&
    b.kind === 'Num' &&
    isArith(f.name)
  ) {
    return num(computeArith(f.name, a.value, b.value))
  }
  return app(app(cloneExpr(f), cloneExpr(a)), cloneExpr(b))
}

function isArith(name: PrimName): name is 'add' | 'sub' | 'mul' | 'div' {
  return name === 'add' || name === 'sub' || name === 'mul' || name === 'div'
}

function deltaBinOp(op: BinOp, left: Expr, right: Expr, redexId: NodeId): Rewrite {
  if (isCmp(op)) {
    return {
      expr: bool(computeCmp(op, left, right)),
      rule: 'comparison',
      explanation: `Compare ${pretty(left)} ${prettyOp(op)} ${pretty(right)}.`,
      redexId,
    }
  }
  if (left.kind !== 'Num' || right.kind !== 'Num') {
    throw new EvalError_(`Operator ${prettyOp(op)} expects numbers, got ${pretty(left)} and ${pretty(right)}`)
  }
  return {
    expr: num(computeArith(op, left.value, right.value)),
    rule: 'arithmetic',
    explanation: `Compute ${pretty(left)} ${prettyOp(op)} ${pretty(right)}.`,
    redexId,
  }
}

function isCmp(op: BinOp): boolean {
  return op === 'eq' || op === 'neq' || op === 'lt' || op === 'gt' || op === 'le' || op === 'ge'
}

function computeArith(op: 'add' | 'sub' | 'mul' | 'div' | BinOp, left: number, right: number): number {
  switch (op) {
    case 'add':
      return left + right
    case 'sub':
      return left - right
    case 'mul':
      return left * right
    case 'div':
      if (right === 0) throw new EvalError_('Division by zero')
      return left / right
    default:
      throw new EvalError_(`Not an arithmetic operator: ${op}`)
  }
}

function computeCmp(op: BinOp, left: Expr, right: Expr): boolean {
  if (op === 'eq') return eqExpr(left, right)
  if (op === 'neq') return !eqExpr(left, right)
  if (left.kind !== 'Num' || right.kind !== 'Num') {
    throw new EvalError_(`Operator ${prettyOp(op)} expects numbers, got ${pretty(left)} and ${pretty(right)}`)
  }
  switch (op) {
    case 'lt':
      return left.value < right.value
    case 'gt':
      return left.value > right.value
    case 'le':
      return left.value <= right.value
    case 'ge':
      return left.value >= right.value
    default:
      throw new EvalError_(`Unknown comparison ${op}`)
  }
}

function eqExpr(left: Expr, right: Expr): boolean {
  if (left.kind === 'Num' && right.kind === 'Num') return left.value === right.value
  if (left.kind === 'Bool' && right.kind === 'Bool') return left.value === right.value
  if (left.kind === 'List' && right.kind === 'List') {
    if (left.items.length !== right.items.length) return false
    return left.items.every((item, i) => eqExpr(item, right.items[i]!))
  }
  throw new EvalError_(`Cannot compare ${pretty(left)} and ${pretty(right)} for equality`)
}

function stuckMessage(expr: Expr): string {
  return `Cannot reduce ${pretty(expr)}. The expression is stuck.`
}

export function ruleLabel(rule: ReductionRule): string {
  switch (rule) {
    case 'start':
      return 'Program'
    case 'arithmetic':
      return 'Arithmetic'
    case 'comparison':
      return 'Comparison'
    case 'let-subst':
      return 'Let substitution'
    case 'beta':
      return 'β-reduction'
    case 'partial-apply':
      return 'Partial application'
    case 'map-nil':
      return 'map []'
    case 'map-cons':
      return 'map (x:xs)'
    case 'fold-nil':
      return 'fold []'
    case 'fold-cons':
      return 'fold (x:xs)'
    case 'filter-nil':
      return 'filter []'
    case 'filter-cons':
      return 'filter (x:xs)'
    case 'if-true':
      return 'if True'
    case 'if-false':
      return 'if False'
    case 'cons-collapse':
      return 'List cons'
    case 'unary-neg':
      return 'Negation'
    case 'done':
      return 'Value'
  }
}
