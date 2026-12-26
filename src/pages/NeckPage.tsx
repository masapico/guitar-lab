import { useState } from 'react'
import { pluck, type TransportEvent } from '../audio/engine'
import { usePlayer } from '../audio/usePlayer'
import { Fretboard, type Dot } from '../components/Fretboard'
import { KeySelect, oneOf, PageHead, PlayButton, PositionSelect, ScaleSelect, Segments, useUrlState } from '../components/ui'
import { CORE_TYPES, fingeringType, neckNotes, positionForType, positionNotes, type FretNote } from '../theory/fingering'
import { fitKey, keysFor, MAJOR_KEYS, pretty, SCALES, scaleNotes, type ScaleId } from '../theory/notes'

const VIEWS = [
  { value: 'one', label: '1つの型' },
  { value: 'positions', label: '同じキーの5か所' },
  { value: 'keys', label: '同じ位置の全キー' },
  { value: 'neck', label: '指板全体' },
] as const
type View = (typeof VIEWS)[number]['value']
type LabelMode = 'finger' | 'degree' | 'name'

const STRETCH: Record<string, string> = {
  '1': '人差し指を 1 フレット低く伸ばす型です。',
  '2': '4 フレットの中に収まり、ストレッチがいらない型です。',
  '3': '4 フレットの中に収まり、ストレッチがいらない型です。',
  '4': '小指を 1 フレット高く伸ばす型です。',
}

export function NeckPage({ params }: { params: URLSearchParams }) {
  const [raw, set] = useUrlState('neck', params, { key: 'C', scale: 'major', pos: 2, view: 'one', show: 'finger' })
  const [active, setActive] = useState<FretNote | null>(null)
  const { playing, start, stop } = usePlayer(132)

  const scale = oneOf(raw.scale, Object.keys(SCALES) as ScaleId[], 'major')
  const key = fitKey(/^[A-G](#|b)?$/.test(raw.key) ? raw.key : 'C', scale)
  const pos = Math.min(12, Math.max(1, Math.round(raw.pos)))
  const view = oneOf<View>(raw.view, VIEWS.map((v) => v.value), 'one')
  const show = oneOf<LabelMode>(raw.show, ['finger', 'degree', 'name'], 'finger')
  const type = fingeringType(key, scale, pos)

  const dots = (notes: FretNote[]): Dot[] =>
    notes.map((n) => ({
      string: n.string,
      fret: n.fret,
      text: show === 'finger' ? String(n.finger) : show === 'degree' ? n.degree : n.name,
      tone: n.degree === '1' ? 'root' : n.stretch ? 'stretch' : 'note',
    }))

  const playUpDown = () => {
    const notes = positionNotes(key, scale, pos)
    const seq = [...notes, ...notes.slice(0, -1).reverse()]
    const events: TransportEvent[] = seq.map((n, i) => ({ beat: i / 2, play: (t, spb) => pluck(n.midi, t, spb / 2), ui: () => setActive(n) }))
    start({ events, length: seq.length / 2 + 0.5, loop: false, onStop: () => setActive(null) })
  }
  const change = (patch: Parameters<typeof set>[0]) => {
    if (playing) stop()
    set(patch)
  }
  const single = view === 'one'
  const label = `${pretty(key)} ${SCALES[scale].label}`

  return (
    <>
      <PageHead title="指板と運指タイプ">
        手の位置(ポジション)とキーの組み合わせで、使う指の型が決まります。型は 5 つ覚えれば、指板のどこでも弾き始められます。
      </PageHead>
      <Segments label="表示" value={view} options={[...VIEWS]} onChange={(v) => change({ view: v })} />
      <div className="controls">
        {view !== 'keys' && <KeySelect value={key} scale={scale} onChange={(k) => change({ key: k })} />}
        <ScaleSelect value={scale} onChange={(v) => change({ scale: v, key: fitKey(key, v) })} />
        {(single || view === 'keys') && <PositionSelect value={pos} onChange={(p) => change({ pos: p })} />}
        {view !== 'neck' && (
          <Segments<LabelMode> label="音の表示" value={show} onChange={(v) => set({ show: v })} options={[{ value: 'finger', label: '指番号' }, { value: 'degree', label: '度数' }, { value: 'name', label: '音名' }]} />
        )}
        {single && <PlayButton playing={playing} onToggle={playing ? stop : playUpDown} label="音を聴く" />}
      </div>

      {single && (
        <section>
          <h2>{label}、第{pos}ポジション{type && `、タイプ ${type}`}</h2>
          <Fretboard label={`${label} 第${pos}ポジション`} from={pos < 4 ? 0 : pos - 2} to={Math.max(9, pos + 6)} position={pos} active={active} dots={dots(positionNotes(key, scale, pos))} />
          <p className="note">
            {type ? STRETCH[type[0]] : '開放弦を使うポジションです。フレット番号と指番号が一致します。'}
            {scale !== 'major' && pos > 1 && ' 型の名前は平行調のメジャーで数えています。変化音の指番号はアプリの計算によるもので、同じ弦に同じ指が並ぶ所は指をずらして弾きます。'}
          </p>
          <p><a className="button" href={`#/exercise?key=${encodeURIComponent(key)}&scale=${scale}&pos=${pos}&pattern=scale`}>この型を譜面で練習する</a></p>
        </section>
      )}

      {view === 'positions' && (
        <div className="neck-list">
          {CORE_TYPES.map((t) => ({ t, p: positionForType(key, scale, t) })).sort((a, b) => a.p - b.p).map(({ t, p }) => (
            <section key={t}>
              <h2>第{p}ポジション、タイプ {t}</h2>
              <Fretboard label={`${label} 第${p}ポジション タイプ${t}`} from={1} to={17} position={p} dots={dots(positionNotes(key, scale, p))} />
            </section>
          ))}
        </div>
      )}

      {view === 'keys' && (
        pos < 2
          ? <p className="note">第1ポジションは開放弦を使うため、型の比較はありません。第2ポジション以上を選んでください。</p>
          : <div className="neck-list two">
              {[...CORE_TYPES, '1B', '1C', '1D', '4A', '4B', '4C', '4D'].map((t) => {
                const k = keysFor(scale).find((x) => fingeringType(x, scale, pos) === t)!
                return (
                  <section key={t}>
                    <h2>{pretty(k)}、タイプ {t}</h2>
                    <Fretboard label={`${pretty(k)} 第${pos}ポジション タイプ${t}`} from={pos - 1} to={pos + 5} position={pos} dots={dots(positionNotes(k, scale, pos))} />
                  </section>
                )
              })}
            </div>
      )}

      {view === 'neck' && (
        <section>
          <h2>{label}、15フレットまで</h2>
          <Fretboard
            label={`${label} 指板全体`}
            to={15}
            dots={neckNotes(key, scale).map((n) => ({ string: n.string, fret: n.fret, text: n.name, tone: n.degree === '1' ? 'root' : 'note' }))}
            onPick={(s, f) => pluck([40, 45, 50, 55, 59, 64][s] + f)}
          />
          <p className="note">フレットを押すと音が鳴ります。構成音: {scaleNotes(key, scale).map((n) => pretty(n.name)).join('  ')}</p>
        </section>
      )}

      <section>
        <h2>ポジションとタイプの早見表</h2>
        <div className="scroll">
          <table className="matrix">
            <thead><tr><th scope="col">タイプ</th>{Array.from({ length: 11 }, (_, i) => <th scope="col" key={i}>{i + 2}</th>)}</tr></thead>
            <tbody>
              {CORE_TYPES.map((t) => (
                <tr key={t}>
                  <th scope="row">{t}</th>
                  {Array.from({ length: 11 }, (_, i) => {
                    const k = MAJOR_KEYS.find((x) => fingeringType(x, 'major', i + 2) === t)!
                    const on = scale === 'major' && k === key && i + 2 === pos && single
                    return (
                      <td key={i}>
                        <button type="button" aria-pressed={on} aria-label={`${pretty(k)} メジャー 第${i + 2}ポジション`} onClick={() => change({ key: k, scale: 'major', pos: i + 2, view: 'one' })}>{pretty(k)}</button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">横がポジション、マスの中がメジャー・キーです。押すとその型を表示します。</p>
      </section>
    </>
  )
}
