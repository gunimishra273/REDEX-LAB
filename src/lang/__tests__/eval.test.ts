import { describe, expect, it } from 'vitest'
import { EXAMPLES } from '../examples'
import { CHALLENGES } from '../challenges'
import { createSession, evaluateAll } from '../session'
import { step } from '../eval'
import { parse } from '../parse'
import { pretty } from '../pretty'
import { isValue } from '../ast'

function result(source: string): string {
  return evaluateAll(source).pretty
}

describe('evaluation', () => {
  it('reduces arithmetic leftmost-innermost', () => {
    expect(result('(2 + 3) * 4')).toBe('20')
    const first = step(parse('(2 + 3) * 4'))
    expect(pretty(first.expr)).toBe('5 * 4')
    expect(first.rule).toBe('arithmetic')
  })

  it('substitutes let bindings', () => {
    expect(result('let x = 10 in x + 5')).toBe('15')
  })

  it('applies lambdas with beta reduction', () => {
    expect(result('(\\x -> x * 2) 5')).toBe('10')
  })

  it('binds functions and applies them', () => {
    expect(result('let inc = \\x -> x + 1 in inc 4')).toBe('5')
  })

  it('evaluates map element by element', () => {
    const session = createSession('map (\\x -> x * 2) [2, 4, 6]')
    expect(session.error).toBeNull()
    expect(session.snapshots.some((snap) => snap.rule === 'map-cons')).toBe(true)
    expect(session.snapshots.at(-1)?.pretty).toBe('[4, 8, 12]')
  })

  it('evaluates fold by updating an accumulator', () => {
    const session = createSession('fold (+) 0 [1, 2, 3, 4]')
    expect(session.error).toBeNull()
    expect(session.snapshots.some((snap) => snap.rule === 'fold-cons')).toBe(true)
    expect(session.snapshots.at(-1)?.pretty).toBe('10')
  })

  it('evaluates filter using predicates', () => {
    expect(result('filter (\\x -> x > 2) [1, 2, 3, 4]')).toBe('[3, 4]')
  })

  it('respects variable shadowing', () => {
    expect(result('let x = 1 in let x = x + 10 in x')).toBe('11')
    expect(result('let x = 8 in (\\x -> x + 1) 2')).toBe('3')
  })

  it('does not capture free variables under shadowing binders', () => {
    expect(result('let x = 1 in let y = x in let x = 2 in y')).toBe('1')
    expect(result('(\\x -> (\\y -> x)) 3 4')).toBe('3')
    expect(result('let x = 5 in (\\y -> x) 0')).toBe('5')
  })

  it('records immutable snapshots for previous/next playback', () => {
    const session = createSession('let x = 2 + 3 in x * 4')
    expect(session.snapshots.length).toBeGreaterThan(2)
    expect(session.snapshots[0]?.pretty).toBe('let x = 2 + 3 in x * 4')
    expect(session.snapshots[1]?.pretty).toBe('let x = 5 in x * 4')
    expect(session.snapshots.at(-1)?.done).toBe(true)
    expect(session.snapshots.at(-1)?.pretty).toBe('20')
  })

  it('every built-in example reaches its expected value', () => {
    for (const example of EXAMPLES) {
      expect(result(example.code), example.id).toBe(example.expected)
    }
  })

  it('every challenge reaches its expected value', () => {
    for (const challenge of CHALLENGES) {
      expect(result(challenge.code), challenge.id).toBe(challenge.expected)
    }
  })

  it('raises evaluation errors without crashing', () => {
    expect(createSession('x + 1').error?.kind).toBe('eval')
    expect(createSession('True + 1').error?.kind).toBe('eval')
    expect(createSession('1 / 0').error?.kind).toBe('eval')
    expect(createSession('map (\\x -> x) 5').error?.kind).toBe('eval')
  })

  it('raises syntax errors for invalid programs', () => {
    const session = createSession('(1 +')
    expect(session.error?.kind).toBe('syntax')
    expect(session.snapshots).toEqual([])
  })

  it('enforces an evaluation step limit', () => {
    const session = createSession('(\\x -> x x) (\\x -> x x)', 20)
    expect(session.error?.message).toMatch(/diverging|Unbound|stopped/i)
  })

  it('stops on values', () => {
    const expr = parse('42')
    expect(isValue(expr)).toBe(true)
    expect(step(expr).done).toBe(true)
  })
})
