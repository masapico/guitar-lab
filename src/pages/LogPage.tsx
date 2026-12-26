import { useRef, useState } from 'react'
import { PageHead, Select } from '../components/ui'
import { unitById, UNITS } from '../data/curriculum'
import { dayKey, getState, minutesByDay, parseState, setState, streak, useStore } from '../state/store'
import { PATTERNS, type PatternId } from '../theory/exercises'
import { pretty, SCALES, type ScaleId } from '../theory/notes'

const QUIZ: Record<string, string> = { read: '譜面 → 指板', name: '指板 → 音名', interval: '音程(見る)', ear: '音程(聴く)', chord: 'コードの構成音' }

export function LogPage() {
  const s = useStore()
  const file = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const days = minutesByDay(s.sessions)
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - 13 + i)
    return { d, min: days.get(dayKey(d)) ?? 0 }
  })
  const peak = Math.max(s.dailyGoal, ...last14.map((x) => x.min))
  const total = Math.round(s.sessions.reduce((a, x) => a + x.seconds, 0) / 60)
  const done = UNITS.filter((u) => s.units[u.id]?.done).length

  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `guitar-lab-${dayKey(new Date())}.json`
    a.click()
    URL.revokeObjectURL(url)
  }
  const restore = async (f: File) => {
    const next = parseState(await f.text())
    if (!next) return setMessage('このファイルは Guitar Lab の記録として読み込めませんでした。今の記録はそのままです。')
    if (!confirm('今の記録を、ファイルの内容で置き換えます。よろしいですか?')) return
    setState(() => next)
    setMessage('記録を読み込みました。')
  }

  return (
    <>
      <PageHead title="練習の記録">画面上部のタイマーで計った時間が、ここに積み上がります。</PageHead>
      <dl className="figures">
        <div><dt>続いている日数</dt><dd>{streak(s.sessions)}<small>日</small></dd></div>
        <div><dt>合計</dt><dd>{total >= 60 ? (total / 60).toFixed(1) : total}<small>{total >= 60 ? '時間' : '分'}</small></dd></div>
        <div><dt>終えた単元</dt><dd>{done}<small>/ {UNITS.length}</small></dd></div>
      </dl>

      <section>
        <div className="row-head">
          <h2>この2週間</h2>
          <Select label="1日の目標" value={s.dailyGoal} onChange={(v) => setState(() => ({ dailyGoal: v }))} options={[...new Set([10, 15, 20, 30, 45, 60, 90, s.dailyGoal])].sort((a, b) => a - b).map((n) => ({ value: n, label: `${n}分` }))} />
        </div>
        <div className="days">
          {last14.map(({ d, min }) => (
            <div key={dayKey(d)} title={`${d.getMonth() + 1}/${d.getDate()} ${Math.round(min)}分`}>
              <span>{min ? Math.round(min) : ''}</span>
              <i className={min >= s.dailyGoal ? 'full' : ''} style={{ height: `${(min / peak) * 100}%` }} />
              <small>{d.getDate()}</small>
            </div>
          ))}
        </div>
        <p className="note">数字は分。目標に届いた日は赤くなります。</p>
      </section>

      <div className="two-col">
        <section>
          <h2>クイズの正答率</h2>
          {Object.keys(s.quiz).length === 0 ? <p className="note">まだありません。<a href="#/trainer">トレーニングを始める</a></p> : (
            <ul className="bars">
              {Object.entries(s.quiz).filter(([k]) => QUIZ[k]).map(([k, q]) => (
                <li key={k}><span>{QUIZ[k]}</span><b>{Math.round((q.right / q.total) * 100)}%</b><i style={{ width: `${(q.right / q.total) * 100}%` }} /><small>{q.total}問</small></li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2>到達テンポ</h2>
          {Object.keys(s.tempos).length === 0 ? <p className="note">まだありません。<a href="#/exercise">練習譜を開く</a></p> : (
            <ul className="tempos">
              {Object.entries(s.tempos).map(([id, bpm]) => {
                const [key, scale, pos, pattern, value] = id.split('|')
                const q = new URLSearchParams({ key, scale, pos, pattern, bpm: String(bpm), ...(value?.startsWith('L') ? { level: value.slice(1) } : { value: value ?? '8' }) })
                return <li key={id}><a href={`#/exercise?${q}`}>{pretty(key)} {SCALES[scale as ScaleId]?.label}、第{pos}ポジション、{PATTERNS[pattern as PatternId]?.label}</a><b>♩={bpm}</b></li>
              })}
            </ul>
          )}
        </section>
      </div>

      <section>
        <h2>最近の練習</h2>
        {s.sessions.length === 0 ? <p className="note">まだありません。上のタイマーを押して始めてください。</p> : (
          <ul className="sessions">
            {s.sessions.slice(-10).reverse().map((x) => {
              const d = new Date(x.at)
              return <li key={x.at}><time dateTime={x.at}>{d.getMonth() + 1}/{d.getDate()} {String(d.getHours()).padStart(2, '0')}:{String(d.getMinutes()).padStart(2, '0')}</time><span>{(x.unit && unitById(x.unit)?.title) ?? ''}</span><b>{x.seconds < 60 ? `${x.seconds}秒` : `${Math.round(x.seconds / 60)}分`}</b></li>
            })}
          </ul>
        )}
      </section>

      <section>
        <h2>バックアップ</h2>
        <p>記録はこのブラウザの中だけに保存されます。別の端末へ移すときや、ブラウザのデータを消す前に書き出してください。</p>
        <div className="quiz-actions">
          <button type="button" onClick={save}>ファイルに書き出す</button>
          <button type="button" onClick={() => file.current?.click()}>ファイルから読み込む</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = '' }} />
        </div>
        <p role="status">{message}</p>
      </section>
    </>
  )
}
