import { useState } from 'react'
import { click, pluck, strum, type TransportEvent } from '../audio/engine'
import { usePlayer } from '../audio/usePlayer'
import { ChordDiagram, mutedStrings, voicingDots } from '../components/ChordDiagram'
import { Fretboard } from '../components/Fretboard'
import { clampBpm, KeySelect, oneOf, PageHead, PlayButton, PositionSelect, Select, Tempo, Toggle, useUrlState } from '../components/ui'
import { STRUMS } from '../data/strums'
import { chordTones, progressionChords, PROGRESSIONS, QUALITIES, voiceLead } from '../theory/chords'
import { positionNotes } from '../theory/fingering'
import { fitKey, parseNote, pretty } from '../theory/notes'

const MARK = { D: '↓', U: '↑', B: '低', x: '×', '.': '' } as const
const SPOKEN = { D: 'ダウン', U: 'アップ', B: '低音', x: 'ミュート', '.': '休み' } as const

export function RhythmPage({ params }: { params: URLSearchParams }) {
  const [raw, set] = useUrlState('rhythm', params, { style: 'swing', key: 'C', prog: '251', bpm: STRUMS.find((x) => x.id === params.get('style'))?.tempo ?? 120, seventh: true, bass: true, click: false, guitar: true, pos: 5 })
  const [slot, setSlot] = useState<number | null>(null)
  const [bar, setBar] = useState(0)
  const bpm = clampBpm(raw.bpm)
  const { playing, start, stop } = usePlayer(bpm)

  const style = STRUMS.find((s) => s.id === raw.style) ?? STRUMS[0]
  const prog = PROGRESSIONS.find((p) => p.id === raw.prog) ?? PROGRESSIONS[0]
  const scale = prog.minor ? 'harMinor' : 'major'
  const key = fitKey(/^[A-G](#|b)?$/.test(raw.key) ? raw.key : 'C', scale)
  const pos = oneOf(raw.pos, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 5)
  const chords = progressionChords(key, prog, raw.seventh)
  const path = voiceLead(chords, 'shell', [1, 2, 3])
  const beatsPerBar = style.beats === 3 ? 3 : 4
  const name = (i: number) => `${pretty(chords[i].root)}${QUALITIES[chords[i].quality].suffix}`
  const bassNote = (i: number) => {
    const m = 36 + parseNote(chords[i].root).pc
    return m < 40 ? m + 12 : m
  }

  const change = (patch: Parameters<typeof set>[0]) => {
    if (playing) stop()
    set(patch)
  }

  const begin = () => {
    const total = chords.length * beatsPerBar
    const events: TransportEvent[] = []
    for (let b = -beatsPerBar; b < total; b++)
      if (b < 0 || raw.click) events.push({ beat: b, play: (t) => click(t, (b + beatsPerBar) % beatsPerBar === 0) })
    chords.forEach((_, i) => {
      events.push({ beat: i * beatsPerBar, ui: () => setBar(i) })
      if (raw.bass && !style.pattern.includes('B'))
        events.push({ beat: i * beatsPerBar, play: (t, spb) => pluck(bassNote(i) - 12, t, spb * beatsPerBar * 0.9, 0.5) })
    })
    for (let base = 0; base < total; base += style.beats)
      style.pattern.forEach((p, k) => {
        const inBeat = k % style.grid
        const offset = style.swing && style.grid === 2 && inBeat === 1 ? 2 / 3 : inBeat / style.grid
        const beat = base + Math.floor(k / style.grid) + offset
        const chord = Math.floor(beat / beatsPerBar)
        // 次に弾く所まで伸ばす。短く切るスタイルは半拍強で止める
        let gap = 1
        while (gap < style.pattern.length && style.pattern[(k + gap) % style.pattern.length] === '.') gap++
        const hold = Math.min(style.short ? 0.6 : 4, gap / style.grid)
        events.push({
          beat,
          ui: () => setSlot(k),
          play: (t, spb) => {
            if (!raw.guitar || p === '.') return
            const midis = path[chord].map((n) => n.midi)
            if (p === 'B') pluck(bassNote(chord), t, spb * hold, 0.5)
            else if (p === 'x') strum(midis, t, 0.03, false, 0.18)
            else strum(midis, t, spb * hold, p === 'U', p === 'U' ? 0.22 : 0.3)
          },
        })
      })
    start({ events, length: total, loop: true, onStop: () => { setSlot(null); setBar(0) } })
  }

  const tones = new Map(chordTones(chords[bar] ?? chords[0]).map((t) => [t.pc, t.label]))

  return (
    <>
      <PageHead title="リズムギターと伴奏">{style.tip}</PageHead>
      <div className="controls">
        <Select label="スタイル" value={style.id} onChange={(v) => change({ style: v, bpm: STRUMS.find((s) => s.id === v)!.tempo })} options={STRUMS.map((s) => ({ value: s.id, label: s.label }))} />
        <Select label="コード進行" value={prog.id} onChange={(v) => {
          const next = PROGRESSIONS.find((p) => p.id === v)!
          change({ prog: v, key: fitKey(key, next.minor ? 'harMinor' : 'major') })
        }} options={PROGRESSIONS.map((p) => ({ value: p.id, label: p.label }))} />
        <KeySelect value={key} scale={scale} onChange={(k) => change({ key: k })} />
      </div>
      <div className="transport">
        <PlayButton playing={playing} onToggle={playing ? stop : begin} />
        <Tempo bpm={bpm} onChange={(n) => set({ bpm: n })} />
      </div>
      <div className="toggles">
        <Toggle label="ギター" checked={raw.guitar} onChange={(v) => change({ guitar: v })} />
        <Toggle label="ベース" checked={raw.bass} onChange={(v) => change({ bass: v })} />
        <Toggle label="クリック" checked={raw.click} onChange={(v) => change({ click: v })} />
        <Toggle label="セブンス" checked={raw.seventh} onChange={(v) => change({ seventh: v })} />
      </div>

      <section>
        <h2>右手のパターン</h2>
        <div className="pattern" style={{ '--slots': style.pattern.length / (style.beats === 8 ? 2 : 1) } as React.CSSProperties}>
          {style.pattern.map((p, k) => (
            <div key={k} className={`slot${k % style.grid === 0 ? ' beat' : ''}${slot === k ? ' on' : ''}${p === '.' ? ' rest' : ''}`} aria-label={SPOKEN[p]}>
              <b>{MARK[p]}</b>
              <small>{k % style.grid === 0 ? ((k / style.grid) % beatsPerBar) + 1 : style.grid === 4 ? ['', 'e', 'と', 'a'][k % 4] : 'と'}</small>
            </div>
          ))}
        </div>
        <p className="note">↓ ダウン、↑ アップ、低 = 低音弦だけ、× = ミュート。空欄でも右手は振り続けます。{style.swing && ' 裏拍は3連符の3つ目に置きます。'}</p>
      </section>

      <section>
        <h2>コードの流れ</h2>
        <ol className="lead plain">
          {path.map((v, i) => (
            <li key={i}>
              <button type="button" className={`form${playing && bar === i ? ' on' : ''}`} onClick={() => { if (!playing) { setBar(i); strum(v.map((n) => n.midi), 0, 2) } }}>
                <strong>{name(i)}</strong>
                <ChordDiagram title={name(i)} dots={voicingDots(v)} muted={mutedStrings(v)} />
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <div className="row-head">
          <h2>{name(bar)} の上で弾ける音</h2>
          <PositionSelect value={pos} onChange={(p) => set({ pos: p })} />
        </div>
        <Fretboard
          label={`${name(bar)} のコードトーンとスケール音`}
          from={pos < 2 ? 0 : Math.max(1, pos - 2)}
          to={pos < 2 ? 6 : pos + 6}
          position={pos}
          dots={positionNotes(key, scale, pos).map((n) => {
            const label = tones.get(n.midi % 12)
            return { string: n.string, fret: n.fret, text: label ?? '', tone: label === 'R' ? 'root' : label ? 'note' : 'faint' }
          })}
        />
        <p className="note">文字のある音がコードトーンで、小節の頭の着地点になります。即興の練習では「ギター」を切って、ベースとクリックだけにするのも有効です。</p>
      </section>
    </>
  )
}
