import type { Voicing } from '../theory/chords'
import { pretty } from '../theory/notes'

interface Props {
  title?: string
  dots: { string: number; fret: number; text: string; root?: boolean }[]
  open?: number[]
  muted?: number[]
}

export const voicingDots = (v: Voicing) => v.map((n) => ({ string: n.string, fret: n.fret, text: n.label, root: n.label === 'R' }))
export const mutedStrings = (v: Voicing) => [0, 1, 2, 3, 4, 5].filter((s) => !v.some((n) => n.string === s))

export function ChordDiagram({ title, dots, open = [], muted = [] }: Props) {
  const frets = dots.map((d) => d.fret)
  const max = Math.max(...frets)
  const first = max <= 4 ? 1 : Math.min(...frets)
  const rows = Math.max(4, max - first + 1)
  const X = (s: number) => 34 + s * 18
  const Y = (f: number) => 26 + (f - first + 0.5) * 24
  return (
    <svg viewBox={`0 0 142 ${34 + rows * 24}`} className="chord-svg" role="img" aria-label={title ? `${title} のフォーム` : 'コードフォーム'}>
      {Array.from({ length: rows + 1 }, (_, i) => (
        <line key={i} x1={34} x2={124} y1={26 + i * 24} y2={26 + i * 24} className={i === 0 && first === 1 ? 'cd-nut' : 'cd-line'} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((s) => (
        <line key={s} x1={X(s)} x2={X(s)} y1={26} y2={26 + rows * 24} className="cd-line" />
      ))}
      {first > 1 && <text x={12} y={Y(first) + 5} className="cd-fret">{first}</text>}
      {open.map((s) => <circle key={s} cx={X(s)} cy={15} r={4.5} className="cd-open" />)}
      {muted.map((s) => <text key={s} x={X(s)} y={20} className="cd-mute">×</text>)}
      {dots.map((d) => (
        <g key={d.string} className={d.root ? 'cd-dot root' : 'cd-dot'}>
          <circle cx={X(d.string)} cy={Y(d.fret)} r={9} />
          <text x={X(d.string)} y={Y(d.fret) + 3.8}>{pretty(d.text)}</text>
        </g>
      ))}
    </svg>
  )
}
