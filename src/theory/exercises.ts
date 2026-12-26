/** 練習譜の自動生成。教本の譜例は使わず、同じ課題を扱うオリジナルの音列を作る。 */
import { positionNotes, type FretNote } from './fingering'
import { mod, type ScaleId } from './notes'

export type PatternId = 'scale' | 'thirds' | 'fours' | 'triads' | 'sevenths' | 'melody' | 'rhythm'
export const PATTERNS: Record<PatternId, { label: string; hint: string }> = {
  scale: { label: 'スケール上下行', hint: 'ポジションの最低音から最高音まで、全音域を往復します。' },
  thirds: { label: '3度のシークエンス', hint: '1-3, 2-4, 3-5… と、弦の移動が増える並びです。' },
  fours: { label: '4音のシークエンス', hint: '1-2-3-4, 2-3-4-5… と順に上がって下ります。' },
  triads: { label: 'ダイアトニック・トライアド', hint: '各音の上に積んだ三和音を分散して弾きます。' },
  sevenths: { label: 'ダイアトニック・セブンス', hint: '各音の上に積んだ四和音を分散して弾きます。' },
  melody: { label: '初見メロディ', hint: '毎回ちがう旋律です。止まらずに最後まで弾くのが課題です。' },
  rhythm: { label: 'リズム読み(1音)', hint: '主音だけで、リズムを読むことに集中します。' },
}

export type Dur = 'w' | 'hd' | 'h' | 'qd' | 'q' | '8' | '16'
export const TICKS: Record<Dur, number> = { w: 48, hd: 36, h: 24, qd: 18, q: 12, '8': 6, '16': 3 }

export interface ScoreNote {
  note: FretNote | null // null = 休符
  dur: Dur
  triplet?: boolean // 8分3連(3音で1拍)
  tie?: boolean // 前の音とタイでつながる
  start: number // 曲頭からの tick(4分音符 = 12)
  ticks: number
  pick?: 'down' | 'up'
}
export interface Exercise {
  bars: ScoreNote[][]
  beatsPerBar: number
  range: FretNote[] // 使っているポジションの全音(低い順)
}

export interface ExerciseOptions {
  key: string
  scale: ScaleId
  position: number
  pattern: PatternId
  value: '4' | '8' | '8t' | '16' // スケール系の音価
  level: number // メロディ・リズムの難度 1-5
  bars: number
  beats: 3 | 4
  seed: number
}

export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Cell = { beats: number; notes: [Dur, ('r' | 't')?][] }
const c = (beats: number, ...notes: Cell['notes']): Cell => ({ beats, notes })
const T3: Cell = c(1, ['8', 't'], ['8', 't'], ['8', 't'])

export const RHYTHM_LEVELS = [
  '4分・2分音符',
  '8分音符と休符',
  '付点4分とタイ',
  'シンコペーション',
  '3連符・16分音符',
]
const CELLS: Cell[][] = [
  [c(1, ['q']), c(1, ['q']), c(2, ['h'])],
  [c(1, ['q']), c(1, ['8'], ['8']), c(1, ['8'], ['8']), c(1, ['q', 'r'])],
  [c(1, ['8'], ['8']), c(2, ['qd'], ['8']), c(1, ['q']), c(2, ['h'])],
  [c(2, ['8'], ['q'], ['8']), c(1, ['8', 'r'], ['8']), c(1, ['8'], ['8']), c(2, ['qd'], ['8'])],
  [T3, c(1, ['16'], ['16'], ['16'], ['16']), c(1, ['8'], ['16'], ['16']), c(1, ['16'], ['16'], ['8']), c(1, ['q'])],
]

function rhythmBar(beats: number, level: number, rand: () => number): Cell['notes'] {
  const pool = CELLS[level - 1]
  const out: Cell['notes'] = []
  let left = beats
  while (left > 0) {
    const fits = pool.filter((x) => x.beats <= left)
    const cell = fits[Math.floor(rand() * fits.length)]
    out.push(...cell.notes)
    left -= cell.beats
  }
  return out
}

/** オルタネイト・ピッキング: 拍の中の位置で上下を決める(休符で空いても手は止めない) */
function pickFor(start: number, sixteenths: boolean, triplet: boolean | undefined): 'down' | 'up' {
  const inBeat = start % 12
  if (triplet) return Math.round(start / 4) % 2 === 0 ? 'down' : 'up'
  if (sixteenths) return (inBeat / 3) % 2 === 0 ? 'down' : 'up'
  return inBeat === 0 ? 'down' : 'up'
}

function withTiming(bars: Omit<ScoreNote, 'start' | 'ticks' | 'pick'>[][]): ScoreNote[][] {
  let t = 0
  return bars.map((bar) => {
    // 16分を含む拍は、8分の位置もダウンになる
    const fine = new Set<number>()
    bar.reduce((at, n) => {
      if (n.dur === '16') fine.add(Math.floor(at / 12))
      return at + (n.triplet ? 4 : TICKS[n.dur])
    }, t)
    return bar.map((n) => {
      const ticks = n.triplet ? 4 : TICKS[n.dur]
      const s: ScoreNote = { ...n, start: t, ticks }
      if (n.note && !n.tie) s.pick = pickFor(t, fine.has(Math.floor(t / 12)), n.triplet)
      t += ticks
      return s
    })
  })
}

const upDown = (n: number) => [...Array(n).keys(), ...[...Array(n).keys()].slice(1, -1).reverse(), 0]

function sequence(o: ExerciseOptions, range: FretNote[]): FretNote[] {
  const n = range.length
  const groups = (shape: number[]) => {
    const top = n - 1 - Math.max(...shape)
    const up = [...Array(top + 1).keys()]
    return [
      ...up.flatMap((i) => shape.map((d) => i + d)),
      ...[...up].reverse().flatMap((i) => [...shape].reverse().map((d) => i + d)),
    ]
  }
  const idx =
    o.pattern === 'thirds' ? groups([0, 2])
    : o.pattern === 'fours' ? groups([0, 1, 2, 3])
    : o.pattern === 'triads' ? groups([0, 2, 4])
    : o.pattern === 'sevenths' ? groups([0, 2, 4, 6])
    : upDown(n)
  return idx.map((i) => range[i])
}

/** 残りの長さを音符ひとつで埋められる最大の音価 */
const fill = (ticks: number): Dur[] => {
  const out: Dur[] = []
  let left = ticks
  for (const d of ['w', 'hd', 'h', 'qd', 'q', '8', '16'] as Dur[])
    while (TICKS[d] <= left) {
      out.push(d)
      left -= TICKS[d]
    }
  return out
}

export function generate(o: ExerciseOptions): Exercise {
  const range = positionNotes(o.key, o.scale, o.position)
  const barTicks = o.beats * 12

  if (o.pattern === 'melody' || o.pattern === 'rhythm') {
    const rand = rng(o.seed)
    const tonic = range[0] && scaleTonicIndex(range)
    let i = tonic
    let last: FretNote | null = null
    const bars: Omit<ScoreNote, 'start' | 'ticks' | 'pick'>[][] = []
    for (let b = 0; b < o.bars; b++) {
      if (b === o.bars - 1) {
        // 主音に着地して終わる
        const goal = o.pattern === 'rhythm' ? tonic : nearestTonic(range, i)
        bars.push([{ note: range[goal], dur: o.beats === 4 ? 'w' : 'hd' }])
        break
      }
      const cells = rhythmBar(o.beats, o.level, rand)
      bars.push(
        cells.map(([dur, flag], k) => {
          const triplet = flag === 't'
          if (flag === 'r') {
            last = null
            return { note: null, dur }
          }
          const tie = k === 0 && b > 0 && last !== null && o.level >= 3 && o.level < 5 && rand() < 0.4
          if (!tie && o.pattern === 'melody') {
            // 順次進行を中心に、ときどき 3〜5 度の跳躍を混ぜる
            const r = rand()
            const size = r < 0.62 ? 1 : r < 0.86 ? 2 : r < 0.95 ? 3 : 4
            const middle = (range.length - 1) / 2
            const upward = rand() < 0.5 - (i - middle) / (range.length * 1.4)
            i = Math.min(range.length - 1, Math.max(0, i + (upward ? size : -size)))
          }
          last = range[i]
          return { note: range[i], dur, triplet, tie }
        }),
      )
    }
    return { bars: withTiming(bars), beatsPerBar: o.beats, range }
  }

  const notes = sequence(o, range)
  const triplet = o.value === '8t'
  const dur: Dur = o.value === '4' ? 'q' : o.value === '16' ? '16' : '8'
  const each = triplet ? 4 : TICKS[dur]
  const perBar = barTicks / each
  const bars: Omit<ScoreNote, 'start' | 'ticks' | 'pick'>[][] = []
  for (let k = 0; k < notes.length; k += perBar)
    bars.push(notes.slice(k, k + perBar).map((note) => ({ note, dur, triplet })))
  // 最後の小節の余りは、最後の音を伸ばすか休符で埋める
  const tail = bars[bars.length - 1]
  if (triplet) while (tail.length % 3) tail.push({ note: tail[tail.length - 1].note, dur, triplet })
  const rest = barTicks - tail.length * each
  if (rest > 0) for (const d of fill(rest).reverse()) tail.push({ note: null, dur: d })
  return { bars: withTiming(bars), beatsPerBar: o.beats, range }
}

function scaleTonicIndex(range: FretNote[]) {
  const tonics = range.map((n, i) => (n.degree === '1' ? i : -1)).filter((i) => i >= 0)
  return tonics.sort((a, b) => Math.abs(a - range.length / 2) - Math.abs(b - range.length / 2))[0]
}
function nearestTonic(range: FretNote[], from: number) {
  return range
    .map((n, i) => ({ n, i }))
    .filter((x) => x.n.degree === '1')
    .sort((a, b) => Math.abs(a.i - from) - Math.abs(b.i - from))[0].i
}

/** デュオ用: スケール上で 3 度下の音(実音)。音域より下なら 6 度上に置く */
export function harmonyBelow(note: FretNote, range: FretNote[]): number {
  const names = new Map(range.map((n) => [mod(n.midi, 12), true]))
  let count = 0
  for (let m = note.midi - 1; m > note.midi - 12; m--) {
    if (names.has(mod(m, 12)) && ++count === 2) return m < 40 ? m + 12 : m
  }
  return note.midi
}
