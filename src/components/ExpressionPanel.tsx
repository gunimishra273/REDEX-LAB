import { CheckCircle2, Sparkles } from 'lucide-react'
import { prettySegments, type Snapshot } from '../lang'

type Props = {
  snapshot: Snapshot | null
  total: number
  errorText: string | null
}

export function ExpressionPanel({ snapshot, total, errorText }: Props) {
  if (!snapshot) {
    return (
      <section className="flex min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#17171a]/60 px-6 text-center">
        <Sparkles className="mb-3 h-8 w-8 text-orange-400/70" />
        <h2 className="text-base font-medium text-stone-200">No evaluation yet</h2>
        <p className="mt-1 max-w-sm text-sm text-stone-500">
          Load an example or write a program, then press Run. Each Next click is a real small-step
          reduction.
        </p>
      </section>
    )
  }

  const segments = prettySegments(snapshot.expr, snapshot.redexId)
  const rule = snapshot.done ? snapshot.ruleLabel : (snapshot.nextRuleLabel ?? snapshot.ruleLabel)

  return (
    <section className="flex min-h-0 flex-col rounded-2xl border border-white/8 bg-[#17171a]/90">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-4 py-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">
            Current expression
          </h2>
          <p className="mt-0.5 text-sm text-stone-500">
            Step {snapshot.stepIndex} of {Math.max(total - 1, 0)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {snapshot.done ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-xs text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Final value
            </span>
          ) : (
            <span className="rounded-full border border-orange-400/30 bg-orange-400/10 px-2.5 py-1 text-xs text-orange-200">
              {rule}
            </span>
          )}
        </div>
      </div>
      <div className="flex-1 px-4 py-5">
        <p className="font-mono text-lg leading-8 text-stone-100 sm:text-xl">
          {segments.map((segment, i) =>
            segment.highlight ? (
              <mark key={i} className="hl-redex">
                {segment.text}
              </mark>
            ) : (
              <span key={i}>{segment.text}</span>
            ),
          )}
        </p>
        <p className="mt-4 text-sm leading-6 text-stone-400">
          {snapshot.done
            ? snapshot.explanation
            : (snapshot.nextExplanation ?? snapshot.explanation)}
        </p>
        {snapshot.rule !== 'start' && !snapshot.done ? (
          <p className="mt-2 text-xs text-stone-600">Last rule applied: {snapshot.ruleLabel}</p>
        ) : null}
      </div>
      {errorText ? (
        <div className="border-t border-red-500/20 bg-red-500/8 px-4 py-3 text-sm text-red-300">
          {errorText}
        </div>
      ) : null}
    </section>
  )
}
