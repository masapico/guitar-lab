import { practiceHref, UNITS, type Tool, type Unit } from '../data/curriculum'
import { setState, unitState, updateUnit, useStore } from '../state/store'

const TOOL: Record<Tool, string> = { exercise: '練習譜', neck: '指板', chords: 'コード', rhythm: 'リズム', trainer: 'トレーニング' }

export function UnitPage({ unit }: { unit: Unit }) {
  const s = useStore()
  const st = unitState(s, unit.id)
  const i = UNITS.indexOf(unit)
  const prev = UNITS[i - 1]
  const next = UNITS[i + 1]
  const current = s.currentUnit === unit.id

  const finish = () => {
    updateUnit(unit.id, { done: !st.done })
    if (!st.done && current && next) setState(() => ({ currentUnit: next.id }))
  }

  return (
    <article className="unit">
      <header className="page-head">
        <p className="crumb"><a href="#/">学習の流れ</a> / Vol.{unit.vol} / {unit.group}</p>
        <h1>{unit.title}</h1>
        <p className="lede">{unit.summary}</p>
        {!current && <button type="button" onClick={() => setState(() => ({ currentUnit: unit.id }))}>この単元を「いまの単元」にする</button>}
      </header>

      <div className="two-col">
        <div>
          <section>
            <h2>練習する</h2>
            <ol className="menu">
              {unit.practice.map((p) => (
                <li key={p.label}><a href={practiceHref(p)}><span>{p.label}<small>{TOOL[p.tool]}</small></span><b>{p.minutes}分</b></a></li>
              ))}
            </ol>
          </section>
          <section>
            <h2>押さえておくこと</h2>
            <ul className="points">{unit.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </section>
        </div>
        <div>
          <section>
            <h2>できるようになったら印をつける</h2>
            <ul className="goals">
              {unit.goals.map((g, k) => (
                <li key={g}>
                  <label>
                    <input type="checkbox" checked={st.checks.includes(k)} onChange={(e) => updateUnit(unit.id, { checks: e.target.checked ? [...st.checks, k] : st.checks.filter((x) => x !== k) })} />
                    <span>{g}</span>
                  </label>
                </li>
              ))}
            </ul>
            <button type="button" className={st.done ? '' : 'primary'} onClick={finish}>{st.done ? '未終了に戻す' : 'この単元を終える'}</button>
          </section>
          <section>
            <h2>手元の教本とつなげる</h2>
            <div className="field"><label htmlFor="pages">対応するページ</label><input id="pages" value={st.pages} placeholder="例: 60–63" onChange={(e) => updateUnit(unit.id, { pages: e.target.value })} /></div>
            <div className="field"><label htmlFor="memo">メモ</label><textarea id="memo" rows={4} value={st.memo} placeholder="つまずいた小節、次回の開始テンポなど" onChange={(e) => updateUnit(unit.id, { memo: e.target.value })} /></div>
            <p className="note">
              {unit.basis === 'source'
                ? 'この主題は、公開されている書誌情報や紹介文などをもとに置いた単元です。説明と練習はこのアプリのオリジナルです。'
                : 'この主題は、学習の流れからアプリが補った単元です。手元の本では扱いや順序が異なるかもしれません。'}
            </p>
          </section>
        </div>
      </div>

      <nav className="pager" aria-label="前後の単元">
        {prev ? <a href={`#/unit/${prev.id}`}><small>前の単元</small>{prev.title}</a> : <span />}
        {next && <a href={`#/unit/${next.id}`}><small>次の単元</small>{next.title}</a>}
      </nav>
    </article>
  )
}
