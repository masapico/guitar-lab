import { useState } from 'react'
import { strum } from '../audio/engine'
import { usePlayer } from '../audio/usePlayer'
import { ChordDiagram, mutedStrings, voicingDots } from '../components/ChordDiagram'
import { KeySelect, oneOf, PageHead, PlayButton, Segments, Select, Toggle, useUrlState } from '../components/ui'
import {
  chordTones, inversionName, OPEN_CHORDS, progressionChords, PROGRESSIONS, QUALITIES, setLabel, STYLES, voiceLead, voicings,
  type QualityId, type VoicingStyle,
} from '../theory/chords'
import { fitKey, MAJOR_KEYS, OPEN_STRINGS, pretty } from '../theory/notes'

type Mode = VoicingStyle | 'open'
const MODES: { value: Mode; label: string }[] = [
  { value: 'open', label: '開放弦コード' },
  ...(Object.keys(STYLES) as VoicingStyle[]).map((v) => ({ value: v as Mode, label: STYLES[v].label })),
]

export function ChordsPage({ params }: { params: URLSearchParams }) {
  const [raw, set] = useUrlState('chords', params, { style: 'shell', set: 0, key: 'C', prog: '1625', seventh: true, near: 5, root: 'C', quality: 'maj7' })
  const [active, setActive] = useState<number | null>(null)
  const { playing, start, stop } = usePlayer(76)

  const mode = oneOf<Mode>(raw.style, MODES.map((m) => m.value), 'shell')
  const style: VoicingStyle = mode === 'open' ? 'shell' : mode
  const sets = STYLES[style].sets
  const strings = sets[raw.set] ?? sets[0]
  const prog = PROGRESSIONS.find((p) => p.id === raw.prog) ?? PROGRESSIONS[0]
  const scale = prog.minor ? 'harMinor' : 'major'
  const key = fitKey(/^[A-G](#|b)?$/.test(raw.key) ? raw.key : 'C', scale)
  const sevenths = style === 'triad' ? false : style === 'shell' ? raw.seventh : true
  const near = Math.min(9, Math.max(2, raw.near))
  const list = progressionChords(key, prog, sevenths)
  const path = voiceLead(list, style, strings, near)

  const qualities = Object.values(QUALITIES).filter((q) => (style === 'triad' ? q.tones.length === 3 : style === 'shell' ? true : q.tones.length === 4))
  const quality = oneOf<QualityId>(raw.quality, qualities.map((q) => q.id), qualities[0].id)
  const root = oneOf(raw.root, MAJOR_KEYS, 'C')
  const forms = voicings({ root, quality }, style, strings)

  const change = (patch: Parameters<typeof set>[0]) => {
    if (playing) stop()
    set(patch)
  }
  const toggle = () => {
    if (playing) return stop()
    start({
      events: path.map((v, i) => ({ beat: i * 2, play: (t, spb) => strum(v.map((n) => n.midi), t, spb * 1.9), ui: () => setActive(i) })),
      length: path.length * 2,
      loop: true,
      onStop: () => setActive(null),
    })
  }

  return (
    <>
      <PageHead title="コードとボイスリーディング">
        {mode === 'open' ? '第1ポジションで使う基本の形です。図を押すと音が鳴ります。' : STYLES[style].hint}
      </PageHead>
      <Segments label="フォームの種類" value={mode} options={MODES} onChange={(v) => change({ style: v, set: 0 })} />

      {mode === 'open' ? (
        <div className="forms">
          {OPEN_CHORDS.map((c) => (
            <button key={c.name} type="button" className="form" onClick={() => strum(c.frets.flatMap((f, s) => (f === null ? [] : [OPEN_STRINGS[s] + f])), 0, 2)}>
              <strong>{c.name}</strong>
              <ChordDiagram
                title={c.name}
                open={c.frets.flatMap((f, s) => (f === 0 ? [s] : []))}
                muted={c.frets.flatMap((f, s) => (f === null ? [s] : []))}
                dots={c.frets.flatMap((f, s) => (f ? [{ string: s, fret: f, text: String(c.fingers[s]) }] : []))}
              />
            </button>
          ))}
        </div>
      ) : (
        <>
          <section>
            <h2>進行を最小の動きでつなぐ</h2>
            <div className="controls">
              <Select label="コード進行" value={prog.id} onChange={(v) => {
                const next = PROGRESSIONS.find((p) => p.id === v)!
                change({ prog: v, key: fitKey(key, next.minor ? 'harMinor' : 'major') })
              }} options={PROGRESSIONS.map((p) => ({ value: p.id, label: p.label }))} />
              <KeySelect value={key} scale={scale} onChange={(k) => change({ key: k })} />
              <Select label="使う弦" value={sets.indexOf(strings)} onChange={(v) => change({ set: v })} options={sets.map((x, i) => ({ value: i, label: setLabel(x) }))} />
              <Select label="弾く場所" value={near} onChange={(v) => change({ near: v })} options={[2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ value: n, label: `${n}フレット付近` }))} />
              {style === 'shell' && <Toggle label="セブンスにする" checked={raw.seventh} onChange={(v) => change({ seventh: v })} />}
              <PlayButton playing={playing} onToggle={toggle} />
            </div>
            <ol className="lead">
              {path.map((v, i) => (
                <li key={i}>
                  {i > 0 && (
                    <div className="moves" aria-label="前のコードからの動き(半音)">
                      {[...v].reverse().map((n, k) => {
                        const d = n.midi - path[i - 1][v.length - 1 - k].midi
                        return <span key={k} className={d === 0 ? 'same' : ''}>{d === 0 ? '共通' : d > 0 ? `↑${d}` : `↓${-d}`}</span>
                      })}
                    </div>
                  )}
                  <button type="button" className={`form${active === i ? ' on' : ''}`} onClick={() => strum(v.map((n) => n.midi), 0, 2)}>
                    <strong>{pretty(list[i].root)}{QUALITIES[list[i].quality].suffix}</strong>
                    <ChordDiagram title={`${pretty(list[i].root)}${QUALITIES[list[i].quality].suffix}`} dots={voicingDots(v)} muted={mutedStrings(v)} />
                  </button>
                </li>
              ))}
            </ol>
            <p className="note">
              図の間の数字は、各弦の音が動く半音の数です(上が高い弦)。最も動きの少ない形を自動で選んでいます。{' '}
              <a href={`#/rhythm?key=${encodeURIComponent(key)}&prog=${prog.id}`}>この進行をリズムで練習する</a>
            </p>
          </section>

          <section>
            <h2>1つのコードの全フォーム</h2>
            <div className="controls">
              <Select label="ルート" value={root} onChange={(v) => set({ root: v })} options={MAJOR_KEYS.map((k) => ({ value: k, label: pretty(k) }))} />
              <Select label="種類" value={quality} onChange={(v) => set({ quality: v })} options={qualities.map((q) => ({ value: q.id, label: q.label }))} />
              <p className="tones">{chordTones({ root, quality }).map((t) => <span key={t.label}><b>{pretty(t.label)}</b> {pretty(t.name)}</span>)}</p>
            </div>
            <div className="forms">
              {forms.map((v, i) => (
                <button key={i} type="button" className="form" onClick={() => strum(v.map((n) => n.midi), 0, 2)}>
                  <strong>{inversionName(v)}</strong>
                  <ChordDiagram title={`${pretty(root)}${QUALITIES[quality].suffix} ${inversionName(v)}`} dots={voicingDots(v)} muted={mutedStrings(v)} />
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  )
}
