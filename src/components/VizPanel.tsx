import { Boxes, Sigma } from 'lucide-react'
import type { Snapshot, VizState } from '../lang'

type Props = {
  snapshot: Snapshot | null
}

export function VizPanel({ snapshot }: Props) {
  const viz = snapshot?.viz ?? { kind: 'none' as const }

  return (
    <section className="flex min-h-0 flex-col rounded-2xl border border-white/8 bg-[#17171a]/90">
      <div className="border-b border-white/8 px-4 py-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">
          Visualization
        </h2>
        <p className="mt-0.5 text-sm text-stone-500">Driven by the evaluator state</p>
      </div>
      <div className="flex-1 px-4 py-4">{renderViz(viz)}</div>
    </section>
  )
}

function renderViz(viz: VizState) {
  if (viz.kind === 'map') {
    return (
      <div>
        <div className="mb-3 flex items-center gap-2 text-sm text-stone-300">
          <Boxes className="h-4 w-4 text-orange-400" />
          map {viz.fn}
        </div>
        <div className="flex flex-wrap gap-2">
          {viz.cells.map((cell, i) => (
            <div
              key={`${cell.label}-${i}`}
              className={`min-w-14 rounded-xl border px-3 py-3 text-center font-mono text-sm transition ${tone(cell.state)}`}
            >
              <div className="text-[10px] uppercase tracking-wider opacity-70">{cell.state}</div>
              <div className="mt-1">{cell.label}</div>
            </div>
          ))}
        </div>
        {viz.active ? (
          <p className="mt-3 text-xs text-orange-200/80">Reducing {viz.active} for the current element.</p>
        ) : null}
      </div>
    )
  }

  if (viz.kind === 'fold') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm text-stone-300">
          <Sigma className="h-4 w-4 text-orange-400" />
          fold {viz.fn}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Accumulator" value={viz.acc} accent />
          <Stat
            label="Current element"
            value={viz.activeElement ?? (viz.combining ? 'combining…' : '—')}
          />
        </div>
        <div>
          <div className="mb-2 text-[11px] uppercase tracking-[0.16em] text-stone-500">Remaining</div>
          <div className="flex flex-wrap gap-2">
            {viz.remaining.length === 0 ? (
              <span className="text-sm text-stone-500">List consumed</span>
            ) : (
              viz.remaining.map((item, i) => (
                <div
                  key={`${item}-${i}`}
                  className={`rounded-lg border px-2.5 py-2 font-mono text-sm ${
                    i === 0 && !viz.combining
                      ? 'border-orange-400/50 bg-orange-400/15 text-orange-100'
                      : 'border-white/10 bg-white/4 text-stone-300'
                  }`}
                >
                  {item}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    )
  }

  if (viz.kind === 'list') {
    return (
      <div className="flex flex-wrap gap-2">
        {viz.items.map((item, i) => (
          <div
            key={`${item}-${i}`}
            className="rounded-xl border border-emerald-400/25 bg-emerald-400/8 px-3 py-3 font-mono text-sm text-emerald-100"
          >
            {item}
          </div>
        ))}
      </div>
    )
  }

  if (viz.kind === 'value') {
    return (
      <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/8 px-4 py-6 text-center">
        <div className="text-[11px] uppercase tracking-[0.18em] text-emerald-300/80">Value</div>
        <div className="mt-2 font-mono text-2xl text-emerald-100">{viz.pretty}</div>
      </div>
    )
  }

  return (
    <p className="text-sm leading-6 text-stone-500">
      Visualizations appear for lists, map, and fold. Other programs still reduce in the center
      panel.
    </p>
  )
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div
      className={`rounded-xl border px-3 py-3 ${
        accent ? 'border-orange-400/30 bg-orange-400/10' : 'border-white/10 bg-white/4'
      }`}
    >
      <div className="text-[10px] uppercase tracking-[0.16em] text-stone-500">{label}</div>
      <div className="mt-1 font-mono text-sm text-stone-100">{value}</div>
    </div>
  )
}

function tone(state: 'done' | 'active' | 'pending'): string {
  if (state === 'done') return 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100'
  if (state === 'active') return 'border-orange-400/50 bg-orange-400/15 text-orange-50 shadow-[0_0_18px_rgba(255,122,61,0.18)]'
  return 'border-white/10 bg-white/4 text-stone-400'
}
