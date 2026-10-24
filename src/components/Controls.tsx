import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'

type Props = {
  index: number
  total: number
  playing: boolean
  speed: number
  canStep: boolean
  onPrev: () => void
  onNext: () => void
  onTogglePlay: () => void
  onReset: () => void
  onSpeed: (ms: number) => void
}

export function Controls({
  index,
  total,
  playing,
  speed,
  canStep,
  onPrev,
  onNext,
  onTogglePlay,
  onReset,
  onSpeed,
}: Props) {
  const max = Math.max(total - 1, 0)
  const progress = max === 0 ? 0 : index / max

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-white/8 bg-[#17171a]/90 px-4 py-3 sm:flex-row sm:items-center">
      <div className="flex flex-wrap items-center gap-2">
        <IconButton label="Previous" onClick={onPrev} disabled={index <= 0}>
          <ChevronLeft className="h-4 w-4" />
        </IconButton>
        <IconButton label="Next step" onClick={onNext} disabled={!canStep || index >= max}>
          <ChevronRight className="h-4 w-4" />
        </IconButton>
        <IconButton label={playing ? 'Pause' : 'Auto-play'} onClick={onTogglePlay} disabled={!canStep}>
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </IconButton>
        <IconButton label="Reset" onClick={onReset} disabled={total === 0}>
          <RotateCcw className="h-4 w-4" />
        </IconButton>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
          <div
            className="h-full rounded-full bg-linear-to-r from-orange-400 to-orange-600 transition-all"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-stone-500">
          Speed
          <select
            value={speed}
            onChange={(event) => onSpeed(Number(event.target.value))}
            className="rounded-md border border-white/10 bg-[#101012] px-2 py-1 text-stone-200"
          >
            <option value={1200}>Slow</option>
            <option value={700}>Normal</option>
            <option value={280}>Fast</option>
          </select>
        </label>
      </div>
    </section>
  )
}

function IconButton({
  label,
  children,
  onClick,
  disabled,
}: {
  label: string
  children: ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-stone-200 transition hover:border-orange-400/40 hover:text-orange-100 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}
