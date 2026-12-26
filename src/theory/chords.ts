import { mod, OPEN_STRINGS, scaleNotes, spell, type ScaleId } from './notes'

export type QualityId = 'maj' | 'min' | 'dim' | 'aug' | '6' | 'm6' | '7' | 'maj7' | 'm7' | 'm7b5' | 'dim7' | 'mMaj7'
export interface Quality {
  id: QualityId
  suffix: string
  label: string
  tones: [degree: number, semis: number, label: string][]
}
const q = (id: QualityId, suffix: string, label: string, tones: Quality['tones']): Quality => ({ id, suffix, label, tones })

export const QUALITIES: Record<QualityId, Quality> = {
  maj: q('maj', '', 'メジャー', [[1, 0, 'R'], [3, 4, '3'], [5, 7, '5']]),
  min: q('min', 'm', 'マイナー', [[1, 0, 'R'], [3, 3, '♭3'], [5, 7, '5']]),
  dim: q('dim', 'dim', 'ディミニッシュ(三和音)', [[1, 0, 'R'], [3, 3, '♭3'], [5, 6, '♭5']]),
  aug: q('aug', '+', 'オーギュメント', [[1, 0, 'R'], [3, 4, '3'], [5, 8, '♯5']]),
  '6': q('6', '6', 'メジャー 6th', [[1, 0, 'R'], [3, 4, '3'], [5, 7, '5'], [6, 9, '6']]),
  m6: q('m6', 'm6', 'マイナー 6th', [[1, 0, 'R'], [3, 3, '♭3'], [5, 7, '5'], [6, 9, '6']]),
  maj7: q('maj7', 'maj7', 'メジャー 7th', [[1, 0, 'R'], [3, 4, '3'], [5, 7, '5'], [7, 11, '7']]),
  '7': q('7', '7', 'ドミナント 7th', [[1, 0, 'R'], [3, 4, '3'], [5, 7, '5'], [7, 10, '♭7']]),
  m7: q('m7', 'm7', 'マイナー 7th', [[1, 0, 'R'], [3, 3, '♭3'], [5, 7, '5'], [7, 10, '♭7']]),
  mMaj7: q('mMaj7', 'm(maj7)', 'マイナー・メジャー 7th', [[1, 0, 'R'], [3, 3, '♭3'], [5, 7, '5'], [7, 11, '7']]),
  m7b5: q('m7b5', 'm7♭5', 'ハーフ・ディミニッシュ', [[1, 0, 'R'], [3, 3, '♭3'], [5, 6, '♭5'], [7, 10, '♭7']]),
  dim7: q('dim7', 'dim7', 'ディミニッシュ 7th', [[1, 0, 'R'], [3, 3, '♭3'], [5, 6, '♭5'], [7, 9, '♭♭7']]),
}

export interface Chord {
  root: string
  quality: QualityId
}
export const chordTones = (c: Chord) =>
  QUALITIES[c.quality].tones.map(([d, s, label]) => ({ ...spell(c.root, d, s), label }))

export interface VoicedNote {
  string: number
  fret: number
  midi: number
  name: string
  label: string
}
export type Voicing = VoicedNote[] // 低い弦から順

export type VoicingStyle = 'triad' | 'shell' | 'drop2' | 'drop3'
export const STYLES: Record<VoicingStyle, { label: string; hint: string; sets: number[][] }> = {
  shell: {
    label: '3音フォーム(低音弦)',
    hint: 'リズムギター向き。余分な弦はミュートし、上の弦は鳴らさない。',
    sets: [[0, 2, 3], [1, 2, 3], [2, 3, 4]],
  },
  triad: {
    label: 'トライアド(隣接3弦)',
    hint: '基本形・第1転回形・第2転回形が弦セットごとに並ぶ。',
    sets: [[3, 4, 5], [2, 3, 4], [1, 2, 3], [0, 1, 2]],
  },
  drop2: {
    label: '4音フォーム(隣接4弦)',
    hint: '一番上の音をメロディと見なして、フォームを選ぶ練習に使う。',
    sets: [[2, 3, 4, 5], [1, 2, 3, 4]],
  },
  drop3: {
    label: '4音フォーム(低音 + 3弦)',
    hint: '低音弦と上3音の間を1本空ける形。間の弦は指の腹でミュートする。',
    sets: [[0, 2, 3, 4], [1, 3, 4, 5]],
  },
}
export const setLabel = (set: number[]) => set.map((s) => 6 - s).join('-') + '弦'

const span = (v: Voicing) => Math.max(...v.map((n) => n.fret)) - Math.min(...v.map((n) => n.fret))

/** 弦セットの上に、手の届くフォームをすべて並べる(ネックの低い順) */
export function voicings(chord: Chord, style: VoicingStyle, set: number[], maxFret = 14): Voicing[] {
  const tones = chordTones(chord)
  const hasSeventh = tones.length === 4
  const ok = (labels: string[]) => {
    if (style !== 'shell' || !hasSeventh) return new Set(labels).size === Math.min(tones.length, set.length)
    // 3音で 4 和音を表す: 3度と7度(6度)は省かない
    return labels.includes(tones[1].label) && labels.includes(tones[3].label) && new Set(labels).size === 3
  }
  const out: Voicing[] = []
  const walk = (i: number, acc: Voicing) => {
    if (i === set.length) {
      if (ok(acc.map((n) => n.label))) out.push(acc)
      return
    }
    for (let f = 1; f <= maxFret; f++) {
      const midi = OPEN_STRINGS[set[i]] + f
      const tone = tones.find((t) => t.pc === mod(midi, 12))
      if (!tone || (acc.length && midi <= acc[acc.length - 1].midi)) continue
      const next = [...acc, { string: set[i], fret: f, midi, name: tone.name, label: tone.label }]
      if (span(next) <= 3 || (style === 'triad' && span(next) <= 4)) walk(i + 1, next)
    }
  }
  walk(0, [])
  if (style === 'triad') {
    // 密集配置だけに絞る
    return out.filter((v) => v[v.length - 1].midi - v[0].midi < 12).sort((a, b) => a[0].fret - b[0].fret)
  }
  return out.sort((a, b) => a[0].midi - b[0].midi || span(a) - span(b))
}

export const inversionName = (v: Voicing) => {
  const l = v[0].label
  if (l === 'R') return '基本形'
  if (l.endsWith('3')) return '第1転回形'
  if (l.endsWith('5')) return '第2転回形'
  return '第3転回形'
}

const move = (a: Voicing, b: Voicing) =>
  a.reduce((sum, n, i) => sum + Math.abs(n.midi - b[i].midi), 0)

/** 進行全体で声部の動きが最小になるフォームの列を選ぶ(動的計画法) */
export function voiceLead(chords: Chord[], style: VoicingStyle, set: number[], near = 5): Voicing[] {
  if (!chords.length) return []
  const layers = chords.map((c) => voicings(c, style, set))
  if (layers.some((l) => !l.length)) return []
  const center = (v: Voicing) => v.reduce((s, n) => s + n.fret, 0) / v.length
  let costs = layers[0].map((v) => Math.abs(center(v) - near) * 2)
  const back: number[][] = []
  for (let i = 1; i < layers.length; i++) {
    const from: number[] = []
    costs = layers[i].map((v, j) => {
      let best = Infinity
      layers[i - 1].forEach((u, k) => {
        const c = costs[k] + move(u, v)
        if (c < best) {
          best = c
          from[j] = k
        }
      })
      return best + Math.abs(center(v) - near) * 0.1
    })
    back.push(from)
  }
  let k = costs.indexOf(Math.min(...costs))
  const path = [layers[layers.length - 1][k]]
  for (let i = back.length - 1; i >= 0; i--) {
    k = back[i][k]
    path.unshift(layers[i][k])
  }
  return path
}

export const totalMotion = (vs: Voicing[]) => vs.slice(1).reduce((s, v, i) => s + move(vs[i], v), 0)

const DIATONIC: Record<'major' | 'harMinor', { triad: QualityId; seventh: QualityId }[]> = {
  major: [
    { triad: 'maj', seventh: 'maj7' }, { triad: 'min', seventh: 'm7' }, { triad: 'min', seventh: 'm7' },
    { triad: 'maj', seventh: 'maj7' }, { triad: 'maj', seventh: '7' }, { triad: 'min', seventh: 'm7' },
    { triad: 'dim', seventh: 'm7b5' },
  ],
  harMinor: [
    { triad: 'min', seventh: 'm7' }, { triad: 'dim', seventh: 'm7b5' }, { triad: 'maj', seventh: 'maj7' },
    { triad: 'min', seventh: 'm7' }, { triad: 'maj', seventh: '7' }, { triad: 'maj', seventh: 'maj7' },
    { triad: 'dim', seventh: 'dim7' },
  ],
}

export interface Progression {
  id: string
  label: string
  minor?: boolean
  degrees: number[] // 1-7。1 小節に 1 コード
}
export const PROGRESSIONS: Progression[] = [
  { id: '1451', label: 'I – IV – V – I', degrees: [1, 4, 5, 1] },
  { id: '1625', label: 'I – VI – II – V', degrees: [1, 6, 2, 5] },
  { id: '251', label: 'II – V – I', degrees: [2, 5, 1, 1] },
  { id: 'cycle', label: 'ダイアトニック 4度進行', degrees: [1, 4, 7, 3, 6, 2, 5, 1] },
  { id: 'm1451', label: 'Im – IVm – V – Im', minor: true, degrees: [1, 4, 5, 1] },
  { id: 'm251', label: 'IIm7♭5 – V7 – Im', minor: true, degrees: [2, 5, 1, 1] },
]

export function progressionChords(key: string, p: Progression, sevenths: boolean): Chord[] {
  const mode = p.minor ? 'harMinor' : 'major'
  // マイナーの III・VI はナチュラル・マイナーと共通。VII だけ導音上に置く
  const roots = scaleNotes(key, (p.minor ? 'harMinor' : 'major') as ScaleId)
  return p.degrees.map((d) => ({
    root: roots[d - 1].name,
    quality: DIATONIC[mode][d - 1][sevenths ? 'seventh' : 'triad'],
  }))
}

/** 第1ポジションで最初に覚える開放弦コード。x = 弾かない(6弦→1弦) */
export const OPEN_CHORDS: { name: string; frets: (number | null)[]; fingers: (number | null)[] }[] = [
  { name: 'C', frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, 0, 1, 0] },
  { name: 'G7', frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1] },
  { name: 'F', frets: [null, null, 3, 2, 1, 1], fingers: [null, null, 3, 2, 1, 1] },
  { name: 'G', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3] },
  { name: 'D', frets: [null, null, 0, 2, 3, 2], fingers: [null, null, 0, 1, 3, 2] },
  { name: 'D7', frets: [null, null, 0, 2, 1, 2], fingers: [null, null, 0, 2, 1, 3] },
  { name: 'A', frets: [null, 0, 2, 2, 2, 0], fingers: [null, 0, 1, 2, 3, 0] },
  { name: 'A7', frets: [null, 0, 2, 0, 2, 0], fingers: [null, 0, 2, 0, 3, 0] },
  { name: 'E', frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0] },
  { name: 'E7', frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0] },
  { name: 'Am', frets: [null, 0, 2, 2, 1, 0], fingers: [null, 0, 2, 3, 1, 0] },
  { name: 'Dm', frets: [null, null, 0, 2, 3, 1], fingers: [null, null, 0, 2, 3, 1] },
  { name: 'Em', frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0] },
  { name: 'B7', frets: [null, 2, 1, 2, 0, 2], fingers: [null, 2, 1, 3, 0, 4] },
]
