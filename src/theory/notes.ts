/** 音名・スケールの綴り。midi は実音(6弦開放 = 40)。譜面上は 1 オクターブ上に書く。 */
export interface Spelled {
  name: string // "Bb"
  pc: number // 0-11
}

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11]
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export const mod = (n: number, m: number) => ((n % m) + m) % m

export const OPEN_STRINGS = [40, 45, 50, 55, 59, 64] // index 0 = 6弦
export const stringNumber = (index: number) => 6 - index

export function parseNote(name: string): { letter: number; alter: number; pc: number } {
  const letter = LETTERS.indexOf(name[0])
  let alter = 0
  for (const c of name.slice(1)) alter += c === '#' ? 1 : c === 'b' ? -1 : 0
  return { letter, alter, pc: mod(LETTER_PC[letter] + alter, 12) }
}

export const sharpName = (pc: number) => SHARP[mod(pc, 12)]

/** 表示用: Bb → B♭, F## → F𝄪 */
export const pretty = (s: string) =>
  s.replace(/##/g, '×').replace(/bb/g, '♭♭').replace(/#/g, '♯').replace(/b/g, '♭')

/** root から「degree 度・semis 半音」の音を正しい文字で綴る */
export function spell(root: string, degree: number, semis: number): Spelled {
  const r = parseNote(root)
  const letter = mod(r.letter + degree - 1, 7)
  const pc = mod(r.pc + semis, 12)
  let alter = mod(pc - LETTER_PC[letter], 12)
  if (alter > 6) alter -= 12
  return { name: LETTERS[letter] + (alter >= 0 ? '#'.repeat(alter) : 'b'.repeat(-alter)), pc }
}

export type ScaleId = 'major' | 'natMinor' | 'harMinor' | 'melMinor'
export interface ScaleDef {
  id: ScaleId
  label: string
  steps: [degree: number, semis: number, label: string][]
}

export const SCALES: Record<ScaleId, ScaleDef> = {
  major: {
    id: 'major',
    label: 'メジャー',
    steps: [[1, 0, '1'], [2, 2, '2'], [3, 4, '3'], [4, 5, '4'], [5, 7, '5'], [6, 9, '6'], [7, 11, '7']],
  },
  natMinor: {
    id: 'natMinor',
    label: 'ナチュラル・マイナー',
    steps: [[1, 0, '1'], [2, 2, '2'], [3, 3, '♭3'], [4, 5, '4'], [5, 7, '5'], [6, 8, '♭6'], [7, 10, '♭7']],
  },
  harMinor: {
    id: 'harMinor',
    label: 'ハーモニック・マイナー',
    steps: [[1, 0, '1'], [2, 2, '2'], [3, 3, '♭3'], [4, 5, '4'], [5, 7, '5'], [6, 8, '♭6'], [7, 11, '7']],
  },
  melMinor: {
    id: 'melMinor',
    label: 'メロディック・マイナー(上行形)',
    steps: [[1, 0, '1'], [2, 2, '2'], [3, 3, '♭3'], [4, 5, '4'], [5, 7, '5'], [6, 9, '6'], [7, 11, '7']],
  },
}

export const MAJOR_KEYS = ['C', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'F#', 'B', 'E', 'A', 'D', 'G']
export const MINOR_KEYS = ['A', 'D', 'G', 'C', 'F', 'Bb', 'Eb', 'G#', 'C#', 'F#', 'B', 'E']
export const keysFor = (scale: ScaleId) => (scale === 'major' ? MAJOR_KEYS : MINOR_KEYS)

export interface ScaleNote extends Spelled {
  degree: string
}
export const scaleNotes = (tonic: string, scale: ScaleId): ScaleNote[] =>
  SCALES[scale].steps.map(([d, s, label]) => ({ ...spell(tonic, d, s), degree: label }))

/** マイナーは平行調(同じ調号)のメジャーを返す */
export const relativeMajor = (tonic: string, scale: ScaleId) =>
  scale === 'major' ? tonic : spell(tonic, 3, 3).name

/** スケールを切り替えたとき、そのスケールで使えるキー名に直す(Db → C# など) */
export function fitKey(tonic: string, scale: ScaleId): string {
  const keys = keysFor(scale)
  if (keys.includes(tonic)) return tonic
  const pc = parseNote(tonic).pc
  return keys.find((k) => parseNote(k).pc === pc) ?? keys[0]
}

/** 譜面上の音の高さ。例 { key: 'bb', octave: 4 }(実音 +12 で記譜) */
export function writtenOctave(name: string, midi: number): number {
  const { letter, alter } = parseNote(name)
  return Math.round((midi + 12 - alter - LETTER_PC[letter]) / 12) - 1
}
