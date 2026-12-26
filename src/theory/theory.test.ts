import { describe, expect, it } from 'vitest'
import { OPEN_CHORDS, PROGRESSIONS, STYLES, QUALITIES, chordTones, progressionChords, totalMotion, voiceLead, voicings, type QualityId, type VoicingStyle } from './chords'
import { PATTERNS, generate, harmonyBelow, type PatternId } from './exercises'
import { CORE_TYPES, fingeringType, positionForType, positionNotes } from './fingering'
import { MAJOR_KEYS, OPEN_STRINGS, SCALES, keysFor, mod, parseNote, scaleNotes, writtenOctave, type ScaleId } from './notes'

const names = (k: string, s: ScaleId) => scaleNotes(k, s).map((n) => n.name).join(' ')

describe('綴り', () => {
  it('調号どおりに綴る', () => {
    expect(names('F', 'major')).toBe('F G A Bb C D E')
    expect(names('F#', 'major')).toBe('F# G# A# B C# D# E#')
    expect(names('A', 'harMinor')).toBe('A B C D E F G#')
    expect(names('G#', 'harMinor')).toBe('G# A# B C# D# E F##')
    expect(names('C', 'melMinor')).toBe('C D Eb F G A B')
  })
  it('実音より1オクターブ上に記譜する', () => {
    expect(writtenOctave('E', 40)).toBe(3)
    expect(writtenOctave('E', 64)).toBe(5)
    expect(writtenOctave('Cb', 59)).toBe(5)
    expect(writtenOctave('B#', 60)).toBe(4)
  })
})

describe('運指タイプ', () => {
  it('第2ポジションの5つのキー', () => {
    expect(['C', 'F', 'G', 'D', 'A'].map((k) => fingeringType(k, 'major', 2))).toEqual(['1', '1A', '2', '3', '4'])
  })
  it('Cメジャーの5つのポジション', () => {
    expect(CORE_TYPES.map((t) => positionForType('C', 'major', t))).toEqual([2, 9, 7, 12, 5])
  })
  it('タイプ1(C, 第2ポジション)のフレットと指', () => {
    const byString = [0, 1, 2, 3, 4, 5].map((s) =>
      positionNotes('C', 'major', 2).filter((n) => n.string === s).map((n) => `${n.fret}:${n.finger}`).join(' '))
    expect(byString).toEqual(['1:1 3:2 5:4', '2:1 3:2 5:4', '2:1 3:2 5:4', '2:1 4:3 5:4', '3:2 5:4', '1:1 3:2 5:4'])
  })
  it('タイプ2・3はストレッチなし、1系は1の指、4系は4の指だけ伸ばす', () => {
    for (const key of MAJOR_KEYS)
      for (let p = 2; p <= 12; p++) {
        const t = fingeringType(key, 'major', p)!
        const fingers = new Set(positionNotes(key, 'major', p).filter((n) => n.stretch).map((n) => n.finger))
        expect([...fingers]).toEqual(t[0] === '1' ? [1] : t[0] === '4' ? [4] : [])
      }
  })
  it('全キー・全スケール・全ポジションで音が抜けず、指が重ならない', () => {
    for (const scale of Object.keys(SCALES) as ScaleId[])
      for (const key of keysFor(scale))
        for (let p = 1; p <= 12; p++) {
          const ns = positionNotes(key, scale, p)
          const pcs = new Set(scaleNotes(key, scale).map((n) => n.pc))
          const where = `${key} ${scale} pos${p}`
          for (let m = ns[0].midi; m <= ns[ns.length - 1].midi; m++)
            expect(ns.filter((n) => n.midi === m).length, `${where} midi${m}`).toBe(pcs.has(mod(m, 12)) ? 1 : 0)
          const seen = new Set(ns.map((n) => `${n.string}-${n.finger}`))
          // 変化音のあるマイナーは、同じ指をずらして弾く箇所がどうしても残る
          if (scale === 'major' || scale === 'natMinor') expect(seen.size, where).toBe(ns.length)
          for (const n of ns) expect(OPEN_STRINGS[n.string] + n.fret).toBe(n.midi)
        }
  })
})

describe('コード', () => {
  it('どのスタイル・弦セット・種類にもフォームがある', () => {
    for (const style of Object.keys(STYLES) as VoicingStyle[])
      for (const set of STYLES[style].sets)
        for (const quality of Object.keys(QUALITIES) as QualityId[]) {
          const four = QUALITIES[quality].tones.length === 4
          if ((style === 'triad' && four) || (style.startsWith('drop') && !four)) continue
          for (const root of MAJOR_KEYS)
            expect(voicings({ root, quality }, style, set).length, `${style} ${set} ${root}${quality}`).toBeGreaterThan(0)
        }
  })
  it('開放弦コードの構成音が正しい', () => {
    for (const c of OPEN_CHORDS) {
      const m = /^([A-G])(m?)(7?)$/.exec(c.name)!
      const pcs = new Set(chordTones({ root: m[1], quality: m[2] ? 'min' : m[3] ? '7' : 'maj' }).map((t) => t.pc))
      const got = new Set(c.frets.flatMap((f, s) => (f === null ? [] : [mod(OPEN_STRINGS[s] + f, 12)])))
      for (const pc of got) expect(pcs.has(pc), c.name).toBe(true)
      expect(got.has(parseNote(m[1]).pc) && got.size >= 3, c.name).toBe(true)
    }
  })
  it('ボイスリーディングは1声あたり平均3半音以内で進む', () => {
    for (const p of PROGRESSIONS)
      for (const key of ['C', 'G', 'Bb']) {
        const v = voiceLead(progressionChords(key, p, true), 'shell', [1, 2, 3])
        expect(v.length).toBe(p.degrees.length)
        expect(totalMotion(v) / (v.length - 1) / 3).toBeLessThan(3)
      }
  })
})

describe('練習譜', () => {
  it('どの設定でも小節がちょうど埋まる', () => {
    for (const pattern of Object.keys(PATTERNS) as PatternId[])
      for (const beats of [3, 4] as const)
        for (const value of ['4', '8', '8t', '16'] as const)
          for (let level = 1; level <= 5; level++) {
            const e = generate({ key: 'G', scale: 'major', position: 2, pattern, value, level, bars: 8, beats, seed: level * 7 })
            for (const bar of e.bars)
              expect(bar.reduce((s, n) => s + n.ticks, 0), `${pattern} ${beats} ${value} ${level}`).toBe(beats * 12)
          }
  })
  it('同じ seed なら同じ譜面', () => {
    const o = { key: 'C', scale: 'major', position: 5, pattern: 'melody', value: '8', level: 4, bars: 8, beats: 4, seed: 42 } as const
    expect(generate(o)).toEqual(generate(o))
  })
  it('デュオの相手は3度下', () => {
    const range = positionNotes('C', 'major', 2)
    const g = range.find((n) => n.midi === 55)!
    expect(harmonyBelow(g, range)).toBe(52)
  })
})
