import type { Snapshot } from '../lang'

type Props = {
  snapshots: Snapshot[]
  index: number
  onSelect: (index: number) => void
}

export function HistoryPanel({ snapshots, index, onSelect }: Props) {
  if (snapshots.length === 0) {
    return (
      <section className="rounded-2xl border border-white/8 bg-[#17171a]/80 px-4 py-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">History</h2>
        <p className="mt-2 text-sm text-stone-500">Reduction steps will appear here after you run a program.</p>
      </section>
    )
  }

  return (
    <section className="rounded-2xl border border-white/8 bg-[#17171a]/80">
      <div className="border-b border-white/8 px-4 py-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">History</h2>
      </div>
      <ol className="redex-scroll max-h-48 space-y-1 overflow-auto px-2 py-2">
        {snapshots.map((snap) => {
          const active = snap.stepIndex === index
          return (
            <li key={snap.stepIndex}>
              <button
                type="button"
                onClick={() => onSelect(snap.stepIndex)}
                className={`flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left transition ${
                  active ? 'bg-orange-400/12 ring-1 ring-orange-400/30' : 'hover:bg-white/4'
                }`}
              >
                <span className="mt-0.5 w-8 font-mono text-xs text-stone-500">{snap.stepIndex}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-mono text-sm text-stone-200">{snap.pretty}</span>
                  <span className="block text-xs text-stone-500">
                    {snap.ruleLabel} — {snap.explanation}
                  </span>
                </span>
                {snap.done ? (
                  <span className="mt-1 h-2 w-2 rounded-full bg-emerald-400" title="Final value" />
                ) : null}
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
