/**
 * リーヴィットの運指タイプ。
 * ポジション P は「人差し指の基準フレット」。4 本の指が P〜P+3 を受け持ち、
 *  - タイプ 1 系: 1 の指を P-1 へストレッチ
 *  - タイプ 4 系: 4 の指を P+4 へストレッチ
 *  - タイプ 2・3: ストレッチなし
 * どのタイプになるかはキーとポジションの関係だけで決まる。
 */
import { mod, OPEN_STRINGS, parseNote, relativeMajor, scaleNotes, type ScaleId } from './notes'

export interface FretNote {
  string: number // 0 = 6弦
  fret: number
  midi: number
  name: string
  degree: string
  finger: number // 0 = 開放
  stretch: boolean
}

export type FingeringType = '1' | '1A' | '1B' | '1C' | '1D' | '2' | '3' | '4' | '4A' | '4B' | '4C' | '4D'

/** 第 2 ポジションでのキー(半音)とタイプの対応 */
const TYPE_AT_SECOND: Record<number, FingeringType> = {
  0: '1', 5: '1A', 10: '1B', 3: '1C', 8: '1D',
  7: '2', 2: '3',
  9: '4', 4: '4A', 11: '4B', 6: '4C', 1: '4D',
}
export const CORE_TYPES: FingeringType[] = ['1', '1A', '2', '3', '4']

export function fingeringType(tonic: string, scale: ScaleId, position: number): FingeringType | null {
  if (position < 2) return null // 第 1 ポジションは開放弦を使う
  const pc = parseNote(relativeMajor(tonic, scale)).pc
  return TYPE_AT_SECOND[mod(pc - (position - 2), 12)]
}

/** そのキーを type で弾けるポジション(2〜13) */
export function positionForType(tonic: string, scale: ScaleId, type: FingeringType): number {
  for (let p = 2; p <= 13; p++) if (fingeringType(tonic, scale, p) === type) return p
  throw new Error(`no position for ${type}`)
}

export function positionNotes(tonic: string, scale: ScaleId, position: number): FretNote[] {
  const byPc = new Map(scaleNotes(tonic, scale).map((n) => [n.pc, n]))
  const at = (string: number, fret: number, finger: number, stretch: boolean): FretNote => {
    const midi = OPEN_STRINGS[string] + fret
    const n = byPc.get(mod(midi, 12))!
    return { string, fret, midi, name: n.name, degree: n.degree, finger, stretch }
  }
  const has = (string: number, fret: number) => byPc.has(mod(OPEN_STRINGS[string] + fret, 12))
  const out: FretNote[] = []

  if (position < 2) {
    for (let s = 0; s < 6; s++)
      for (let f = 0; f <= 4; f++) {
        if (!has(s, f)) continue
        if (s === 3 && f === 4) continue // 2弦開放と同音
        out.push(at(s, f, f, false))
      }
    return out
  }

  const type = fingeringType(tonic, scale, position)!
  const low = position - 1
  const high = position + 4
  const covered = new Set<number>()
  for (let s = 0; s < 6; s++)
    for (let f = position; f <= position + 3; f++) {
      const midi = OPEN_STRINGS[s] + f
      if (!has(s, f) || covered.has(midi)) continue // G弦とB弦の重複は低い弦側だけ残す
      covered.add(midi)
      out.push(at(s, f, f - position + 1, false))
    }

  // 基本の 4 フレットに無い音を、1 か 4 の指のストレッチで補う
  for (let midi = OPEN_STRINGS[0] + low; midi <= OPEN_STRINGS[5] + high; midi++) {
    if (!byPc.has(mod(midi, 12)) || covered.has(midi)) continue
    const options: FretNote[] = []
    for (let s = 0; s < 6; s++) {
      const f = midi - OPEN_STRINGS[s]
      if (f === low) options.push(at(s, f, 1, true))
      if (f === high) options.push(at(s, f, 4, true))
    }
    // 音域の端は、そのタイプ本来のストレッチ方向だけ広げる
    const edge = midi < OPEN_STRINGS[0] + position || midi > OPEN_STRINGS[5] + position + 3
    const preferred = type.startsWith('4') ? 4 : 1
    if (edge && ((type === '2' || type === '3') || options[0]?.finger !== preferred)) continue
    // 同じ弦で同じ指を隣のフレットに使う組み合わせは避ける
    const cost = (n: FretNote) =>
      (out.some((o) => o.string === n.string && o.finger === n.finger) ? 10 : 0) + (n.finger === preferred ? 0 : 1)
    options.sort((a, b) => cost(a) - cost(b))
    if (options[0]) out.push(options[0])
  }
  return out.sort((a, b) => a.midi - b.midi)
}

/** 指板全体のスケール音(ポジションに依らない表示用) */
export function neckNotes(tonic: string, scale: ScaleId, maxFret = 15) {
  const byPc = new Map(scaleNotes(tonic, scale).map((n) => [n.pc, n]))
  const out: { string: number; fret: number; midi: number; name: string; degree: string }[] = []
  for (let s = 0; s < 6; s++)
    for (let f = 0; f <= maxFret; f++) {
      const n = byPc.get(mod(OPEN_STRINGS[s] + f, 12))
      if (n) out.push({ string: s, fret: f, midi: OPEN_STRINGS[s] + f, name: n.name, degree: n.degree })
    }
  return out
}
