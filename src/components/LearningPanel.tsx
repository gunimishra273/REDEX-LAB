import { useMemo, useState } from 'react'
import { CHALLENGES } from '../lang'
import { nextStepChoices } from '../lang/quiz'
import type { Session } from '../lang'

type Props = {
  session: Session | null
  index: number
  onJump: (index: number) => void
}

export function LearningPanel({ session, index, onJump }: Props) {
  const [guess, setGuess] = useState<{ session: Session | null; index: number; choiceId: string } | null>(null)
  const [challengeId, setChallengeId] = useState(CHALLENGES[0]!.id)
  const [answer, setAnswer] = useState('')
  const [challengeMsg, setChallengeMsg] = useState<string | null>(null)

  const choices = useMemo(
    () => (session ? nextStepChoices(session, index) : []),
    [session, index],
  )

  const guessId = guess?.session === session && guess.index === index ? guess.choiceId : null
  const challenge = CHALLENGES.find((item) => item.id === challengeId) ?? CHALLENGES[0]!

  return (
    <section className="grid gap-3 lg:grid-cols-2">
      <div className="rounded-2xl border border-white/8 bg-[#17171a]/80 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">
          Predict the next step
        </h2>
        {choices.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">
            Run a program and stop before the final value to practice predicting the next reduction.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {choices.map((choice) => {
              const selected = guessId === choice.id
              const show = guessId != null
              const ok = show && choice.correct
              const bad = show && selected && !choice.correct
              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => setGuess({ session, index, choiceId: choice.id })}
                  className={`block w-full rounded-xl border px-3 py-2 text-left font-mono text-sm transition ${
                    ok
                      ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-100'
                      : bad
                        ? 'border-red-400/40 bg-red-400/10 text-red-200'
                        : 'border-white/10 bg-white/3 text-stone-200 hover:border-orange-400/30'
                  }`}
                >
                  {choice.label}
                </button>
              )
            })}
            {guessId != null ? (
              <button
                type="button"
                onClick={() => {
                  setGuess(null)
                  onJump(index + 1)
                }}
                className="text-xs text-orange-300 hover:underline"
              >
                Reveal and go to next snapshot
              </button>
            ) : null}
          </div>
        )}
      </div>
      <div className="rounded-2xl border border-white/8 bg-[#17171a]/80 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">
          Challenges
        </h2>
        <select
          value={challengeId}
          onChange={(event) => {
            setChallengeId(event.target.value)
            setAnswer('')
            setChallengeMsg(null)
          }}
          className="mt-3 w-full rounded-lg border border-white/10 bg-[#101012] px-2 py-1.5 text-sm text-stone-200"
        >
          {CHALLENGES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
        <p className="mt-2 text-sm text-stone-400">{challenge.prompt}</p>
        <pre className="mt-2 overflow-auto rounded-lg bg-black/30 p-2 font-mono text-xs text-orange-100">
          {challenge.code}
        </pre>
        <div className="mt-3 flex gap-2">
          <input
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder="Final value"
            className="flex-1 rounded-lg border border-white/10 bg-[#101012] px-3 py-1.5 font-mono text-sm text-stone-100"
          />
          <button
            type="button"
            onClick={() => {
              const normalized = answer.trim()
              setChallengeMsg(
                normalized === challenge.expected
                  ? `Correct. ${challenge.hint}`
                  : `Not quite. Hint: ${challenge.hint}`,
              )
            }}
            className="rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-semibold text-stone-950"
          >
            Check
          </button>
        </div>
        {challengeMsg ? <p className="mt-2 text-xs text-stone-400">{challengeMsg}</p> : null}
      </div>
    </section>
  )
}
