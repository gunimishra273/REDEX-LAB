import { describe, expect, it } from 'vitest'
import { parse } from '../parse'
import { pretty } from '../pretty'

function roundTrip(source: string, expected = source): void {
  expect(pretty(parse(source))).toBe(expected)
}

describe('parser', () => {
  it('parses arithmetic with precedence', () => {
    roundTrip('(2 + 3) * 4')
    expect(pretty(parse('1 + 2 * 3'))).toBe('1 + 2 * 3')
  })

  it('parses let, lambda, lists, and application', () => {
    roundTrip('let x = 10 in x + 5')
    roundTrip('(\\x -> x * 2) 5')
    roundTrip('let inc = \\x -> x + 1 in inc 4')
    roundTrip('map (\\x -> x * 2) [2, 4, 6]')
    roundTrip('fold (+) 0 [1, 2, 3, 4]')
  })

  it('parses booleans, comparisons, and if', () => {
    roundTrip('True')
    roundTrip('1 < 2')
    roundTrip('if True then 1 else 0')
  })

  it('parses nested lists', () => {
    roundTrip('[[1, 2], [3]]')
  })

  it('parses multi-parameter lambdas as nested lambdas', () => {
    expect(pretty(parse('\\x y -> x + y'))).toBe('\\x y -> x + y')
  })

  it('reports syntax errors with location', () => {
    expect(() => parse('(1 +')).toThrow(/line/)
    expect(() => parse('let x 10 in x')).toThrow()
  })
})
