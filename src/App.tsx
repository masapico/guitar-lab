import { lazy, Suspense, useEffect, useState } from 'react'
import { unitById } from './data/curriculum'
import { ChordsPage } from './pages/ChordsPage'
import { HomePage } from './pages/HomePage'
import { LogPage } from './pages/LogPage'
import { MetronomePage } from './pages/MetronomePage'
import { NeckPage } from './pages/NeckPage'
import { RhythmPage } from './pages/RhythmPage'
import { UnitPage } from './pages/UnitPage'
import { startTimer, stopTimer, useStore } from './state/store'

// 楽譜の描画ライブラリは大きいので、使う画面でだけ読み込む
const ExercisePage = lazy(() => import('./pages/ExercisePage').then((m) => ({ default: m.ExercisePage })))
const TrainerPage = lazy(() => import('./pages/TrainerPage').then((m) => ({ default: m.TrainerPage })))

const NAV = [
  ['', '学習の流れ'], ['exercise', '練習譜'], ['neck', '指板'], ['chords', 'コード'], ['rhythm', 'リズム'],
  ['trainer', 'トレーニング'], ['metronome', 'メトロノーム'], ['log', '記録'],
] as const

function Timer() {
  const { timerStart } = useStore()
  const [, tick] = useState(0)
  useEffect(() => {
    if (!timerStart) return
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [timerStart])
  const sec = timerStart ? Math.max(0, Math.floor((Date.now() - timerStart) / 1000)) : 0
  return (
    <button type="button" className={`timer${timerStart ? ' on' : ''}`} onClick={timerStart ? stopTimer : startTimer}>
      {timerStart ? <>{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')} 練習を終える</> : '練習時間を計る'}
    </button>
  )
}

export function App() {
  // visit は、同じリンクをもう一度押したときも画面を初期設定から開き直すための番号
  const [{ hash, visit }, go] = useState({ hash: location.hash, visit: 0 })
  useEffect(() => {
    const on = () => {
      go((v) => ({ hash: location.hash, visit: v.visit + 1 }))
      scrollTo(0, 0)
    }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?')
  const [page, id] = path.split('/')
  const params = new URLSearchParams(query)
  const unit = page === 'unit' ? unitById(id) : undefined

  return (
    <>
      <header className="top">
        <div className="bar">
          <a href="#/" className="brand">Guitar Lab</a>
          <nav aria-label="メイン">
            {NAV.map(([to, label]) => (
              <a key={to} href={`#/${to}`} aria-current={page === to || (to === '' && page === 'unit') ? 'page' : undefined}>{label}</a>
            ))}
          </nav>
          <Timer />
        </div>
      </header>
      <main key={visit}>
        <Suspense fallback={<p className="note">読み込んでいます…</p>}>
          {page === 'exercise' ? <ExercisePage params={params} />
            : page === 'neck' ? <NeckPage params={params} />
            : page === 'chords' ? <ChordsPage params={params} />
            : page === 'rhythm' ? <RhythmPage params={params} />
            : page === 'trainer' ? <TrainerPage params={params} />
            : page === 'metronome' ? <MetronomePage params={params} />
            : page === 'log' ? <LogPage />
            : unit ? <UnitPage unit={unit} />
            : <HomePage />}
        </Suspense>
      </main>
    </>
  )
}
