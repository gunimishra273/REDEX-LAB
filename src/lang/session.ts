import type { Expr, LangError, NodeId } from './ast'
import { isValue } from './ast'
import { EvalError_, SyntaxError_, formatLangError } from './errors'
import { peek, type ReductionRule, ruleLabel, step } from './eval'
import { parse } from './parse'
import { pretty } from './pretty'
import { resetRename } from './substitute'
import { extractViz, type VizState } from './viz'

export const MAX_STEPS = 400

export type Snapshot = {
  stepIndex: number
  expr: Expr
  pretty: string
  rule: ReductionRule
  ruleLabel: string
  explanation: string
  redexId: NodeId | null
  nextRule: ReductionRule | null
  nextRuleLabel: string | null
  nextExplanation: string | null
  viz: VizState
  done: boolean
}

export type Session = {
  source: string
  snapshots: Snapshot[]
  error: LangError | null
  errorText: string | null
}

function decorate(expr: Expr, stepIndex: number, rule: ReductionRule, explanation: string): Snapshot {
  const upcoming = isValue(expr) ? null : peek(expr)
  return {
    stepIndex,
    expr,
    pretty: pretty(expr),
    rule,
    ruleLabel: ruleLabel(rule),
    explanation,
    redexId: upcoming?.redexId ?? null,
    nextRule: upcoming?.rule ?? null,
    nextRuleLabel: upcoming ? ruleLabel(upcoming.rule) : null,
    nextExplanation: upcoming?.explanation ?? null,
    viz: extractViz(expr),
    done: isValue(expr),
  }
}

export function createSession(source: string, maxSteps = MAX_STEPS): Session {
  resetRename()
  try {
    const expr = parse(source)
    const snapshots: Snapshot[] = [
      decorate(
        expr,
        0,
        'start',
        'Parsed program. Ready to reduce the leftmost innermost redex.',
      ),
    ]

    let current = expr
    let count = 0
    while (!isValue(current) && count < maxSteps) {
      try {
        const next = step(current)
        current = next.expr
        count += 1
        snapshots.push(decorate(next.expr, snapshots.length, next.rule, next.explanation))
        if (next.done) break
      } catch (err) {
        return {
          source,
          snapshots,
          error: toLangError(err),
          errorText: formatLangError(toLangError(err)),
        }
      }
    }

    if (!isValue(current)) {
      const error: LangError = {
        kind: 'eval',
        message: `Evaluation stopped after ${maxSteps} steps. The program may be diverging.`,
      }
      return { source, snapshots, error, errorText: formatLangError(error) }
    }

    return { source, snapshots, error: null, errorText: null }
  } catch (err) {
    return {
      source,
      snapshots: [],
      error: toLangError(err),
      errorText: formatLangError(toLangError(err)),
    }
  }
}

export function evaluateAll(source: string): { pretty: string; expr: Expr } {
  const session = createSession(source)
  if (session.error) throw new Error(session.errorText ?? session.error.message)
  const last = session.snapshots[session.snapshots.length - 1]
  if (!last) throw new Error('No result')
  return { pretty: last.pretty, expr: last.expr }
}

function toLangError(err: unknown): LangError {
  if (err instanceof SyntaxError_) return err.toLangError()
  if (err instanceof EvalError_) return err.toLangError()
  if (err instanceof Error) return { kind: 'eval', message: err.message }
  return { kind: 'eval', message: 'Unknown error' }
}
