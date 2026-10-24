import type { Session } from './session'

export type QuizChoice = {
  id: string
  label: string
  correct: boolean
}

export function nextStepChoices(session: Session, index: number): QuizChoice[] {
  const current = session.snapshots[index]
  const next = session.snapshots[index + 1]
  if (!current || !next || current.done) return []

  const labels = new Set<string>()
  const ordered: string[] = []
  const add = (label: string) => {
    if (!labels.has(label)) {
      labels.add(label)
      ordered.push(label)
    }
  }

  add(next.pretty)
  add(current.pretty)
  const skip = session.snapshots[index + 2]
  if (skip) add(skip.pretty)
  const last = session.snapshots[session.snapshots.length - 1]
  if (last) add(last.pretty)
  add('[]')
  add('0')
  add('True')

  const picked = ordered.slice(0, 3)
  const seed = current.pretty.length + index * 17
  const shuffled = shuffle(picked, seed)
  return shuffled.map((label, i) => ({
    id: `${index}-${i}`,
    label,
    correct: label === next.pretty,
  }))
}

function shuffle<T>(items: T[], seed: number): T[] {
  const copy = [...items]
  let s = seed + 1
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 1103515245 + 12345) & 0x7fffffff
    const j = s % (i + 1)
    const tmp = copy[i]!
    copy[i] = copy[j]!
    copy[j] = tmp
  }
  return copy
}
