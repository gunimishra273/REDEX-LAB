export type ExampleProgram = {
  id: string
  title: string
  code: string
  concept: string
  expected: string
}

export const EXAMPLES: ExampleProgram[] = [
  {
    id: 'arithmetic',
    title: 'Arithmetic',
    code: '(2 + 3) * 4',
    concept: 'Parentheses force the inner sum to reduce first, then multiplication.',
    expected: '20',
  },
  {
    id: 'let',
    title: 'Let binding',
    code: 'let x = 10 in x + 5',
    concept: 'A let-binding evaluates the right-hand side, then substitutes it into the body.',
    expected: '15',
  },
  {
    id: 'lambda',
    title: 'Lambda application',
    code: '(\\x -> x * 2) 5',
    concept: 'Applying a lambda substitutes the argument for the parameter (β-reduction).',
    expected: '10',
  },
  {
    id: 'fn-bind',
    title: 'Function binding',
    code: 'let inc = \\x -> x + 1 in inc 4',
    concept: 'Functions are values. Binding a lambda and applying it is ordinary substitution.',
    expected: '5',
  },
  {
    id: 'map',
    title: 'Map',
    code: 'map (\\x -> x * 2) [2, 4, 6]',
    concept: 'map walks the list from the left, applying the function to one element per step.',
    expected: '[4, 8, 12]',
  },
  {
    id: 'fold',
    title: 'Fold',
    code: 'fold (+) 0 [1, 2, 3, 4]',
    concept: 'fold (left) threads an accumulator through the list, combining one element at a time.',
    expected: '10',
  },
  {
    id: 'filter',
    title: 'Filter',
    code: 'filter (\\x -> x > 2) [1, 2, 3, 4]',
    concept: 'filter keeps an element only when the predicate reduces to True.',
    expected: '[3, 4]',
  },
  {
    id: 'nested-let',
    title: 'Shadowing',
    code: 'let x = 1 in let x = x + 10 in x',
    concept: 'The inner x is bound to the outer x plus 10. Substitution respects scope.',
    expected: '11',
  },
]
