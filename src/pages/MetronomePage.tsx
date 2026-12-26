import { useState } from 'react'
import { click, type TransportEvent } from '../audio/engine'
import { usePlayer } from '../audio/usePlayer'
import { clampBpm, PageHead, PlayButton, Select, Tempo, useUrlState } from '../components/ui'

export function MetronomePage({ params }: { params: URLSearchParams }) {
  const [s, set] = useUrlState('metronome', params, { bpm: 80, beats: 4, sub: 1, mute: 0, ramp: 0, every: 4 })
  const [beat, setBeat] = useState<number | null>(null)
  const [quiet, setQuiet] = useState(false)
  const bpm = clampBpm(s.bpm)
  const beats = Math.min(7, Math.max(1, Math.round(s.beats)))
  const sub = Math.min(4, Math.max(1, Math.round(s.sub)))
  const { playing, start, stop } = usePlayer(bpm)

  const change = (patch: Parameters<typeof set>[0]) => {
    if (playing) stop()
    set(patch)
  }
  const begin = () => {
    // 1 周 = 鳴る小節 + 鳴らない小節。加速は every 小節ごと
    const cycle = s.mute ? s.mute * 2 : 1
    const bars = s.ramp ? cycle * Math.ceil(s.every / cycle) : cycle
    const events: TransportEvent[] = []
    for (let b = 0; b < bars; b++) {
      const silent = s.mute > 0 && b % cycle >= s.mute
      for (let k = 0; k < beats; k++) {
        events.push({ beat: b * beats + k, ui: () => { setBeat(k); setQuiet(silent) }, play: (t) => { if (!silent) click(t, k === 0) } })
        for (let j = 1; j < sub; j++) events.push({ beat: b * beats + k + j / sub, play: (t) => { if (!silent) click(t, false, 0.12) } })
      }
    }
    let now = bpm
    start({
      events,
      length: bars * beats,
      loop: true,
      onLoop: () => {
        if (!s.ramp) return
        now = clampBpm(now + s.ramp)
        set({ bpm: now })
      },
      onStop: () => { setBeat(null); setQuiet(false) },
    })
  }

  return (
    <>
      <PageHead title="メトロノーム">無音の小節を混ぜると、自分の中の拍がずれていないか確かめられます。</PageHead>
      <div className="metro">
        <div className={`lamps${quiet ? ' quiet-bar' : ''}`} aria-hidden="true">
          {Array.from({ length: beats }, (_, i) => <i key={i} className={beat === i ? 'on' : ''} />)}
        </div>
        <p className="metro-bpm">{bpm}<small>{quiet ? '無音の小節' : '拍/分'}</small></p>
        <Tempo bpm={bpm} onChange={(n) => set({ bpm: n })} />
        <PlayButton playing={playing} onToggle={playing ? stop : begin} label="スタート" />
      </div>
      <div className="controls">
        <Select label="拍子" value={beats} onChange={(v) => change({ beats: v })} options={[2, 3, 4, 5, 6, 7].map((n) => ({ value: n, label: `${n}拍` }))} />
        <Select label="分割" value={sub} onChange={(v) => change({ sub: v })} options={[{ value: 1, label: 'なし' }, { value: 2, label: '8分' }, { value: 3, label: '3連符' }, { value: 4, label: '16分' }]} />
        <Select label="無音の小節" value={s.mute} onChange={(v) => change({ mute: v })} options={[{ value: 0, label: 'なし' }, { value: 1, label: '1小節ごと' }, { value: 2, label: '2小節ごと' }, { value: 4, label: '4小節ごと' }]} />
        <Select label="自動加速" value={s.ramp} onChange={(v) => change({ ramp: v })} options={[{ value: 0, label: 'なし' }, { value: 1, label: '+1' }, { value: 2, label: '+2' }, { value: 4, label: '+4' }]} />
        {s.ramp > 0 && <Select label="加速の間隔" value={s.every} onChange={(v) => change({ every: v })} options={[2, 4, 8, 16].map((n) => ({ value: n, label: `${n}小節` }))} />}
      </div>
    </>
  )
}
