import { useEffect, useRef, useState } from 'react'
import { pluck, strum } from '../audio/engine'
import { Fretboard, type Dot } from '../components/Fretboard'
import { SingleNote } from '../components/Score'
import { KeySelect, oneOf, PageHead, PositionSelect, Segments, Select, useUrlState } from '../components/ui'
import { recordAnswer, useStore } from '../state/store'
import { chordTones, QUALITIES } from '../theory/chords'
import { fitKey, OPEN_STRINGS, pretty, sharpName } from '../theory/notes'
import { chordQuestion, INTERVALS, intervalQuestion, nameQuestion, readQuestion } from '../theory/quiz'

const MODES = [
  { value: 'read', label: '譜面 → 指板' },
  { value: 'name', label: '指板 → 音名' },
  { value: 'interval', label: '音程(見る)' },
  { value: 'ear', label: '音程(聴く)' },
  { value: 'chord', label: 'コードの構成音' },
] as const
type Mode = (typeof MODES)[number]['value']
const HINT: Record<Mode, string> = {
  read: '五線に出た音を、指定のポジションの中で押さえます。',
  name: '光っている場所の音名を答えます。',
  interval: '赤い音から見た、もう1つの音の音程を答えます。',
  ear: '続けて鳴る2つの音の距離を、耳だけで答えます。',
  chord: 'コードに含まれる音をすべて選びます。',
}

/** 出題・採点・次の問題への送りを共通化する。1 問につき最初の答えだけを記録する */
function useQuiz<Q>(mode: Mode, make: (last?: Q) => Q, deps: unknown[]) {
  const [q, setQ] = useState<Q>(() => make())
  const [result, setResult] = useState<'good' | 'bad' | null>(null)
  const scored = useRef(false)
  const timer = useRef(0)
  const next = () => {
    clearTimeout(timer.current)
    scored.current = false
    setResult(null)
    setQ((last) => make(last))
  }
  const first = useRef(true)
  useEffect(() => {
    if (first.current) first.current = false
    else next()
    // 出題条件が変わったときだけ作り直す
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => () => clearTimeout(timer.current), [])
  const answer = (right: boolean) => {
    if (result === 'good') return
    if (!scored.current) recordAnswer(mode, right)
    scored.current = true
    setResult(right ? 'good' : 'bad')
    if (right) timer.current = window.setTimeout(next, 1100)
  }
  return { q, result, answer, next }
}

const Verdict = ({ result, good, bad }: { result: 'good' | 'bad' | null; good: string; bad: string }) => (
  <p className={`verdict ${result ?? ''}`} role="status">{result === 'good' ? `正解。${good}` : result === 'bad' ? bad : ' '}</p>
)

function ReadQuiz({ musicKey, pos }: { musicKey: string; pos: number }) {
  const { q, result, answer, next } = useQuiz('read', (last?: ReturnType<typeof readQuestion>) => readQuestion(musicKey, 'major', pos, last), [musicKey, pos])
  const [miss, setMiss] = useState<Dot | null>(null)
  const [hint, setHint] = useState(false)
  useEffect(() => { setMiss(null); setHint(false) }, [q])
  const dots: Dot[] = []
  if (miss) dots.push(miss)
  if (result === 'good' || hint) dots.push({ string: q.string, fret: q.fret, text: q.name, tone: 'good' })
  return (
    <>
      <div className="question"><SingleNote name={q.name} midi={q.midi} keySignature={musicKey} /></div>
      <Verdict result={result} good={pretty(q.name)} bad="ちがう音です。もう一度探してみましょう。" />
      <Fretboard
        label="答えの場所を選ぶ"
        from={pos < 2 ? 0 : Math.max(1, pos - 1)}
        to={pos < 2 ? 5 : pos + 5}
        position={pos}
        dots={dots}
        onPick={(s, f) => {
          const midi = OPEN_STRINGS[s] + f
          pluck(midi)
          if (midi === q.midi) {
            setMiss(null)
            answer(true)
          } else if (result !== 'good') {
            setMiss({ string: s, fret: f, text: sharpName(midi), tone: 'bad' })
            answer(false)
          }
        }}
      />
      <div className="quiz-actions">
        <button type="button" onClick={() => { answer(false); setHint(true) }} disabled={result === 'good' || hint}>答えを見る</button>
        <button type="button" onClick={next}>次の問題</button>
      </div>
    </>
  )
}

function NameQuiz({ frets }: { frets: number }) {
  const { q, result, answer, next } = useQuiz('name', (last?: ReturnType<typeof nameQuestion>) => nameQuestion(frets, last), [frets])
  return (
    <>
      <Fretboard label="この場所の音名は?" to={12} dots={[{ string: q.string, fret: q.fret, text: result === 'good' ? q.name : '?', tone: result === 'good' ? 'good' : 'root' }]} />
      <Verdict result={result} good={pretty(q.name)} bad="ちがいます。近くの知っている音から数えてみましょう。" />
      <div className="answers">
        {Array.from({ length: 12 }, (_, pc) => sharpName(pc)).map((n) => (
          <button key={n} type="button" onClick={() => { if (n === q.name) pluck(OPEN_STRINGS[q.string] + q.fret); answer(n === q.name) }}>{pretty(n)}</button>
        ))}
      </div>
      <div className="quiz-actions"><button type="button" onClick={next}>次の問題</button></div>
    </>
  )
}

function IntervalQuiz({ ear }: { ear: boolean }) {
  const { q, result, answer, next } = useQuiz(ear ? 'ear' : 'interval', intervalQuestion, [])
  const low = OPEN_STRINGS[q.a.string] + q.a.fret
  const listen = () => {
    pluck(low, 0, 0.8)
    setTimeout(() => pluck(low + q.semis, 0, 1.2), 700)
  }
  const show = !ear || result === 'good'
  return (
    <>
      {ear && <div className="question"><button type="button" className="primary" onClick={listen}>2つの音を聴く</button></div>}
      {show && (
        <Fretboard label="2つの音の位置" to={12} dots={[
          { ...q.a, text: result === 'good' ? sharpName(low) : '', tone: 'root' },
          { ...q.b, text: result === 'good' ? sharpName(low + q.semis) : '', tone: result === 'good' ? 'good' : 'note' },
        ]} />
      )}
      <Verdict result={result} good={INTERVALS[q.semis - 1]} bad={ear ? 'ちがいます。もう一度聴いてみましょう。' : 'ちがいます。3弦と2弦の間は1フレットずれる点に注意。'} />
      <div className="answers wide">
        {INTERVALS.map((n, i) => (
          <button key={n} type="button" onClick={() => { const ok = i + 1 === q.semis; if (ok && !ear) listen(); answer(ok) }}>{n}</button>
        ))}
      </div>
      <div className="quiz-actions"><button type="button" onClick={next}>次の問題</button></div>
    </>
  )
}

function ChordQuiz() {
  const { q, result, answer, next } = useQuiz('chord', chordQuestion, [])
  const [chosen, setChosen] = useState<number[]>([])
  useEffect(() => setChosen([]), [q])
  const tones = chordTones(q)
  const spelled = tones.map((t) => `${pretty(t.label)}=${pretty(t.name)}`).join('  ')
  const check = () => {
    const ok = chosen.length === tones.length && tones.every((t) => chosen.includes(t.pc))
    if (ok) {
      const base = 48 + tones[0].pc
      strum(tones.map((t) => base + ((t.pc - tones[0].pc + 12) % 12)), 0, 1.5)
    }
    answer(ok)
  }
  return (
    <>
      <div className="question big">{pretty(q.root)}{QUALITIES[q.quality].suffix}<small>{QUALITIES[q.quality].label}、{tones.length}音</small></div>
      <Verdict result={result} good={spelled} bad={`ちがいます。種類の並びは ${tones.map((t) => pretty(t.label)).join('・')} です。`} />
      <div className="answers">
        {Array.from({ length: 12 }, (_, pc) => (
          <button key={pc} type="button" aria-pressed={chosen.includes(pc)} onClick={() => setChosen((c) => (c.includes(pc) ? c.filter((x) => x !== pc) : [...c, pc]))}>{pretty(sharpName(pc))}</button>
        ))}
      </div>
      <div className="quiz-actions">
        <button type="button" className="primary" onClick={check} disabled={!chosen.length || result === 'good'}>答え合わせ</button>
        <button type="button" onClick={next}>次の問題</button>
      </div>
    </>
  )
}

export function TrainerPage({ params }: { params: URLSearchParams }) {
  const [raw, set] = useUrlState('trainer', params, { mode: 'read', key: 'C', pos: 1, frets: 5 })
  const { quiz } = useStore()
  const mode = oneOf<Mode>(raw.mode, MODES.map((m) => m.value), 'read')
  const key = fitKey(/^[A-G](#|b)?$/.test(raw.key) ? raw.key : 'C', 'major')
  const pos = Math.min(12, Math.max(1, Math.round(raw.pos)))
  const frets = oneOf(raw.frets, [4, 5, 7, 12], 5)
  const stat = quiz[mode]
  return (
    <>
      <PageHead title="読譜と耳のトレーニング">{HINT[mode]}</PageHead>
      <Segments label="クイズの種類" value={mode} options={[...MODES]} onChange={(m) => set({ mode: m })} />
      <div className="controls">
        {mode === 'read' && <><KeySelect value={key} scale="major" onChange={(k) => set({ key: k })} /><PositionSelect value={pos} onChange={(p) => set({ pos: p })} /></>}
        {mode === 'name' && <Select label="範囲" value={frets} onChange={(f) => set({ frets: f })} options={[4, 5, 7, 12].map((n) => ({ value: n, label: `${n}フレットまで` }))} />}
        <p className="score-line">{stat ? <>一度で正解 <strong>{Math.round((stat.right / stat.total) * 100)}%</strong>({stat.right} / {stat.total}問)</> : 'まだ記録がありません'}</p>
      </div>
      <div className="quiz" key={mode}>
        {mode === 'read' && <ReadQuiz musicKey={key} pos={pos} />}
        {mode === 'name' && <NameQuiz frets={frets} />}
        {mode === 'interval' && <IntervalQuiz ear={false} />}
        {mode === 'ear' && <IntervalQuiz ear />}
        {mode === 'chord' && <ChordQuiz />}
      </div>
    </>
  )
}
