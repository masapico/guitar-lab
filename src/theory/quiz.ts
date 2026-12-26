import { chordTones, QUALITIES, type Chord, type QualityId } from './chords'
import { positionNotes, type FretNote } from './fingering'
import { MAJOR_KEYS, OPEN_STRINGS, sharpName, type ScaleId } from './notes'

const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]
/** 直前と同じ問題を避けて選ぶ */
const pickOther = <T,>(a: readonly T[], same: (x: T) => boolean): T => pick(a.length > 1 ? a.filter((x) => !same(x)) : a)

export const readQuestion = (key: string, scale: ScaleId, pos: number, last?: FretNote): FretNote =>
  pickOther(positionNotes(key, scale, pos), (n) => n.midi === last?.midi)

export interface FretQuestion { string: number; fret: number; name: string }
export function nameQuestion(maxFret: number, last?: FretQuestion): FretQuestion {
  const all = OPEN_STRINGS.flatMap((o, string) => Array.from({ length: maxFret + 1 }, (_, fret) => ({ string, fret, name: sharpName(o + fret) })))
  return pickOther(all, (q) => q.string === last?.string && q.fret === last.fret)
}

export const INTERVALS = ['短2度', '長2度', '短3度', '長3度', '完全4度', '増4度/減5度', '完全5度', '短6度', '長6度', '短7度', '長7度', 'オクターブ']
export interface IntervalQuestion { a: { string: number; fret: number }; b: { string: number; fret: number }; semis: number }
/** 手の届く範囲(4フレット以内・3弦以内)で 2 音を選ぶ */
export function intervalQuestion(last?: IntervalQuestion): IntervalQuestion {
  const semis = pickOther(INTERVALS.map((_, i) => i + 1), (n) => n === last?.semis)
  const all: IntervalQuestion[] = []
  for (let s = 0; s < 6; s++)
    for (let f = 1; f <= 12; f++)
      for (let s2 = s; s2 <= Math.min(5, s + 3); s2++) {
        const f2 = OPEN_STRINGS[s] + f + semis - OPEN_STRINGS[s2]
        if (f2 >= 1 && f2 <= 12 && Math.abs(f2 - f) <= 3) all.push({ a: { string: s, fret: f }, b: { string: s2, fret: f2 }, semis })
      }
  return pick(all)
}

export function chordQuestion(last?: Chord): Chord {
  const quality = pickOther(Object.keys(QUALITIES) as QualityId[], (q) => q === last?.quality)
  // 重変記号だらけの綴りは出題しない
  const roots = MAJOR_KEYS.filter((root) => chordTones({ root, quality }).every((t) => t.name.length <= 2 || quality === 'dim7'))
  return { root: pick(roots), quality }
}
