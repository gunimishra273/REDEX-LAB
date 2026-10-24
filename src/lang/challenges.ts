export type Challenge = {
  id: string
  title: string
  prompt: string
  code: string
  hint: string
  expected: string
}

export const CHALLENGES: Challenge[] = [
  {
    id: 'c1',
    title: 'Warm-up',
    prompt: 'What does this arithmetic expression reduce to?',
    code: '1 + 2 * 3',
    hint: 'Multiplication binds tighter than addition.',
    expected: '7',
  },
  {
    id: 'c2',
    title: 'Substitution',
    prompt: 'Follow the let-binding carefully.',
    code: 'let y = 3 in let x = y + 1 in x * y',
    hint: 'Bind y first, then x, then multiply.',
    expected: '12',
  },
  {
    id: 'c3',
    title: 'Closures',
    prompt: 'The lambda captures nothing from a later binding of x.',
    code: 'let x = 8 in (\\x -> x + 1) 2',
    hint: 'The parameter x shadows the outer x.',
    expected: '3',
  },
  {
    id: 'c4',
    title: 'Map + lambda',
    prompt: 'Predict the final list.',
    code: 'map (\\n -> n + n) [1, 3, 5]',
    hint: 'Each element is added to itself.',
    expected: '[2, 6, 10]',
  },
  {
    id: 'c5',
    title: 'Fold deeper',
    prompt: 'This fold multiplies instead of adding.',
    code: 'fold (*) 1 [2, 3, 4]',
    hint: 'Start at 1 and multiply each element into the accumulator.',
    expected: '24',
  },
]
