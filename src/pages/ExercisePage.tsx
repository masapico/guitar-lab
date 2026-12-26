import { useMemo, useState } from 'react'
import { click, pluck, type TransportEvent } from '../audio/engine'
import { usePlayer } from '../audio/usePlayer'
import { Fretboard } from '../components/Fretboard'
import { Score } from '../components/Score'
import { clampBpm, KeySelect, oneOf, PageHead, PlayButton, PositionSelect, ScaleSelect, Select, Tempo, Toggle, useUrlState } from '../components/ui'
import { setState, useStore } from '../state/store'
import { generate, harmonyBelow, PATTERNS, RHYTHM_LEVELS, type ExerciseOptions, type PatternId } from '../theory/exercises'
import { fingeringType } from '../theory/fingering'
import { fitKey, pretty, relativeMajor, SCALES, type ScaleId } from '../theory/notes'

const DEFAULTS = {
  key: 'C', scale: 'major', pos: 2, pattern: 'melody', value: '8', level: 2, beats: 4, bpm: 60, ramp: 0,
  duo: false, tab: false, picks: true, sound: true, click: true, loop: true, seed: 1,
}

export function ExercisePage({ params }: { params: URLSearchParams }) {
  const [raw, set] = useUrlState('exercise', params, DEFAULTS)
  const { tempos } = useStore()
  const [active, setActive] = useState<number | null>(null)

  const scale = oneOf(raw.scale, Object.keys(SCALES) as ScaleId[], 'major')
  const s = {
    ...raw,
    scale,
    key: fitKey(/^[A-G](#|b)?$/.test(raw.key) ? raw.key : 'C', scale),
    pos: Math.min(12, Math.max(1, Math.round(raw.pos))),
    pattern: oneOf(raw.pattern, Object.keys(PATTERNS) as PatternId[], 'melody'),
    value: oneOf(raw.value, ['4', '8', '8t', '16'] as const, '8'),
    level: Math.min(5, Math.max(1, Math.round(raw.level))),
    beats: oneOf(raw.beats, [3, 4] as const, 4),
    bpm: clampBpm(raw.bpm),
    ramp: Math.min(12, Math.max(0, raw.ramp)),
  }
  const reading = s.pattern === 'melody' || s.pattern === 'rhythm'
  const { playing, start, stop } = usePlayer(s.bpm)

  const exercise = useMemo(() => {
    const o: ExerciseOptions = {
      key: s.key, scale: s.scale, position: s.pos, pattern: s.pattern, value: s.value, level: s.level, bars: 8, beats: s.beats, seed: s.seed,
    }
    return generate(o)
  }, [s.key, s.scale, s.pos, s.pattern, s.value, s.level, s.beats, s.seed])
  const flat = useMemo(() => exercise.bars.flat(), [exercise])

  // 譜面や音の設定が変わったら、鳴っている音と食い違わないよう止める
  const change = (patch: Partial<typeof DEFAULTS>) => {
    if (playing) stop()
    set(patch)
  }

  const begin = () => {
    const events: TransportEvent[] = []
    const beats = exercise.bars.length * s.beats
    for (let b = -s.beats; b < beats; b++)
      if (b < 0 || s.click) events.push({ beat: b, play: (t) => click(t, (b + s.beats) % s.beats === 0) })
    flat.forEach((n, i) => {
      let ticks = n.ticks
      for (let j = i + 1; flat[j]?.tie; j++) ticks += flat[j].ticks
      const { note } = n
      events.push({
        beat: n.start / 12,
        ui: () => setActive(i),
        play: (t, spb) => {
          if (!note || n.tie) return
          const sec = (ticks / 12) * spb
          if (s.sound) pluck(note.midi, t, sec)
          if (s.duo && s.pattern === 'melody') pluck(harmonyBelow(note, exercise.range), t, sec, 0.35)
        },
      })
    })
    let bpm = s.bpm
    start({
      events,
      length: beats,
      loop: s.loop,
      onLoop: () => {
        if (s.ramp) {
          bpm = clampBpm(bpm + s.ramp)
          set({ bpm })
        }
      },
      onStop: () => setActive(null),
    })
  }

  const type = fingeringType(s.key, s.scale, s.pos)
  const tempoId = [s.key, s.scale, s.pos, s.pattern, reading ? `L${s.level}` : s.value].join('|')
  const best = tempos[tempoId]
  const now = active === null ? null : flat[active]?.note ?? null

  return (
    <>
      <PageHead title="練習譜">{PATTERNS[s.pattern].hint}</PageHead>
      <div className="controls">
        <Select label="課題" value={s.pattern} onChange={(pattern) => change({ pattern })} options={Object.entries(PATTERNS).map(([v, p]) => ({ value: v as PatternId, label: p.label }))} />
        <KeySelect value={s.key} scale={s.scale} onChange={(key) => change({ key })} />
        <ScaleSelect value={s.scale} onChange={(v) => change({ scale: v, key: fitKey(s.key, v) })} />
        <PositionSelect value={s.pos} onChange={(pos) => change({ pos })} />
        {reading
          ? <Select label="リズム" value={s.level} onChange={(level) => change({ level })} options={RHYTHM_LEVELS.map((l, i) => ({ value: i + 1, label: `${i + 1}. ${l}` }))} />
          : <Select label="音価" value={s.value} onChange={(value) => change({ value })} options={[{ value: '4', label: '4分' }, { value: '8', label: '8分' }, { value: '8t', label: '8分3連' }, { value: '16', label: '16分' }]} />}
        <Select label="拍子" value={s.beats} onChange={(beats) => change({ beats })} options={[{ value: 4, label: '4/4' }, { value: 3, label: '3/4' }]} />
      </div>

      <div className="transport">
        <PlayButton playing={playing} onToggle={playing ? stop : begin} />
        <Tempo bpm={s.bpm} onChange={(bpm) => set({ bpm })} />
        {reading && <button type="button" onClick={() => change({ seed: Math.floor(Math.random() * 1e6) })}>別の譜面にする</button>}
      </div>
      <div className="toggles">
        <Toggle label="お手本" checked={s.sound} onChange={(sound) => change({ sound })} />
        {s.pattern === 'melody' && <Toggle label="3度下のデュオ" checked={s.duo} onChange={(duo) => change({ duo })} />}
        <Toggle label="クリック" checked={s.click} onChange={(v) => change({ click: v })} />
        <Toggle label="くり返す" checked={s.loop} onChange={(loop) => change({ loop })} />
        <Toggle label="1周ごとに +4" checked={s.ramp > 0} onChange={(v) => change({ ramp: v ? 4 : 0, ...(v ? { loop: true } : {}) })} />
        <Toggle label="ピッキング記号" checked={s.picks} onChange={(picks) => set({ picks })} />
        <Toggle label="TAB" checked={s.tab} onChange={(tab) => set({ tab })} />
      </div>

      <Score exercise={exercise} keySignature={relativeMajor(s.key, s.scale)} tab={s.tab} picks={s.picks} active={active} />

      <section>
        <h2>この譜面で使う音{type && `(タイプ ${type})`}</h2>
        <Fretboard
          label={`${pretty(s.key)} ${SCALES[s.scale].label} 第${s.pos}ポジションの運指`}
          from={s.pos < 2 ? 0 : Math.max(1, s.pos - 2)}
          to={s.pos < 2 ? 5 : s.pos + 6}
          position={s.pos}
          active={now}
          dots={exercise.range.map((n) => ({ string: n.string, fret: n.fret, text: String(n.finger), tone: n.degree === '1' ? 'root' : n.stretch ? 'stretch' : 'note' }))}
        />
        <p className="note">数字は左手の指番号、赤は主音、点線は指を伸ばす音です。<a href={`#/neck?key=${encodeURIComponent(s.key)}&scale=${s.scale}&pos=${s.pos}`}>指板で詳しく見る</a></p>
      </section>

      <section className="reach">
        <div>
          <h2>到達テンポ</h2>
          <p>{best ? <>この設定の記録は <strong>♩={best}</strong> です。</> : 'この設定の記録はまだありません。2回続けて乱れずに弾けたら記録しましょう。'}</p>
        </div>
        <button type="button" disabled={best === s.bpm} onClick={() => setState((st) => ({ tempos: { ...st.tempos, [tempoId]: s.bpm } }))}>
          {best === s.bpm ? '記録済み' : `♩=${s.bpm} で記録する`}
        </button>
      </section>
    </>
  )
}
