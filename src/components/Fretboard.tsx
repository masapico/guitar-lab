import { OPEN_STRINGS, pretty, sharpName, stringNumber } from '../theory/notes'

export interface Dot {
  string: number
  fret: number
  text?: string
  tone?: 'root' | 'note' | 'faint' | 'stretch' | 'good' | 'bad'
}
interface Props {
  dots: Dot[]
  from?: number
  to?: number
  position?: number // 手の位置(4 フレット)を明るく示す
  active?: { string: number; fret: number } | null
  onPick?: (string: number, fret: number) => void
  label: string
}

const ROW = 30
const COL = 58
const INLAYS = [3, 5, 7, 9, 15, 17]

export function Fretboard({ dots, from = 0, to = 12, position, active, onPick, label }: Props) {
  const left = 44 // 開放弦の列
  const first = Math.max(1, from)
  const cols = to - first + 1
  const w = left + cols * COL + 10
  const top = 8
  const h = ROW * 6
  const x = (fret: number) => (fret < first ? left / 2 : left + (fret - first + 0.5) * COL)
  const y = (string: number) => top + (5 - string + 0.5) * ROW
  const hasNut = first === 1

  return (
    <div className="fretboard" style={{ maxWidth: w * 1.35 }}>
      <svg viewBox={`0 0 ${w} ${top + h + 26}`} style={{ minWidth: Math.min(w, 30 * cols + 60) }} role={onPick ? 'group' : 'img'} aria-label={label}>
        <rect x={left} y={top} width={cols * COL} height={h} className="fb-wood" />
        {position !== undefined && position > 1 && (
          <rect x={left + (position - first) * COL} y={top} width={4 * COL} height={h} className="fb-hand" />
        )}
        {Array.from({ length: cols }, (_, i) => first + i).map((f) => (
          <g key={f}>
            {INLAYS.includes(f) && <circle cx={x(f)} cy={top + h / 2} r={6} className="fb-inlay" />}
            {f === 12 && [1, 5].map((r) => <circle key={r} cx={x(f)} cy={top + ROW * r} r={6} className="fb-inlay" />)}
            <line x1={left + (f - first + 1) * COL} x2={left + (f - first + 1) * COL} y1={top} y2={top + h} className="fb-wire" />
            <text x={x(f)} y={top + h + 18} className="fb-num">{f}</text>
          </g>
        ))}
        <rect x={left - (hasNut ? 5 : 1)} y={top} width={hasNut ? 6 : 2} height={h} className={hasNut ? 'fb-nut' : 'fb-wire-block'} />
        {OPEN_STRINGS.map((_, s) => (
          <line key={s} x1={left} x2={left + cols * COL} y1={y(s)} y2={y(s)} className="fb-string" strokeWidth={3 - s * 0.4} />
        ))}
        {dots.map((d) => {
          const on = active?.string === d.string && active.fret === d.fret
          return (
            <g key={`${d.string}-${d.fret}`} className={`fb-dot ${d.tone ?? 'note'}${on ? ' on' : ''}`}>
              <circle cx={x(d.fret)} cy={y(d.string)} r={on ? 14.5 : 12} />
              {d.text && <text x={x(d.fret)} y={y(d.string) + 4.5}>{pretty(d.text)}</text>}
            </g>
          )
        })}
        {onPick &&
          OPEN_STRINGS.map((open, s) =>
            [...(hasNut ? [0] : []), ...Array.from({ length: cols }, (_, i) => first + i)].map((f) => (
              <rect
                key={`${s}-${f}`}
                x={f < first ? 0 : left + (f - first) * COL}
                y={y(s) - ROW / 2}
                width={f < first ? left - 5 : COL}
                height={ROW}
                className="fb-hit"
                role="button"
                tabIndex={0}
                aria-label={`${stringNumber(s)}弦 ${f}フレット`}
                data-midi={open + f}
                data-pc={sharpName(open + f)}
                onClick={() => onPick(s, f)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onPick(s, f)
                  }
                }}
              />
            )),
          )}
      </svg>
    </div>
  )
}
