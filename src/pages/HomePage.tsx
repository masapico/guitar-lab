import { Fretboard } from '../components/Fretboard'
import { practiceHref, unitById, UNITS, type Unit } from '../data/curriculum'
import { unitState, useStore } from '../state/store'
import { fingeringType, positionNotes } from '../theory/fingering'
import { fitKey, pretty, SCALES, type ScaleId } from '../theory/notes'

/** 単元の中で最初に出てくるキーとポジションを、代表の指板として見せる */
function unitNeck(u: Unit) {
  const p = u.practice.find((x) => x.params.pos !== undefined)?.params ?? { key: u.practice.find((x) => x.params.key)?.params.key ?? 'C', pos: 1 }
  const scale = (p.scale ?? 'major') as ScaleId
  return { scale, key: fitKey(String(p.key), scale), pos: Number(p.pos) }
}

export function HomePage() {
  const s = useStore()
  const unit = unitById(s.currentUnit) ?? UNITS[0]
  const { key, scale, pos } = unitNeck(unit)
  const type = fingeringType(key, scale, pos)
  const minutes = unit.practice.reduce((a, p) => a + p.minutes, 0)

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p>いまの単元、Vol.{unit.vol}</p>
          <h1>{unit.title}</h1>
          <p className="lede">{unit.summary}</p>
        </div>
        <Fretboard
          label={`${pretty(key)} ${SCALES[scale].label} 第${pos}ポジション`}
          to={12}
          position={pos}
          dots={positionNotes(key, scale, pos).map((n) => ({ string: n.string, fret: n.fret, text: n.name, tone: n.degree === '1' ? 'root' : n.stretch ? 'stretch' : 'note' }))}
        />
        <p className="hero-caption">{pretty(key)} {SCALES[scale].label}、第{pos}ポジション{type && `、タイプ ${type}`}。赤は主音です。</p>
      </section>

      <section>
        <div className="row-head">
          <h2>今日のメニュー、約{minutes}分</h2>
          <a href={`#/unit/${unit.id}`}>単元の解説を読む</a>
        </div>
        <ol className="menu">
          {unit.practice.map((p) => (
            <li key={p.label}><a href={practiceHref(p)}><span>{p.label}</span><b>{p.minutes}分</b></a></li>
          ))}
        </ol>
      </section>

      {([1, 2] as const).map((vol) => {
        const units = UNITS.filter((u) => u.vol === vol)
        return (
          <section key={vol} className="volume">
            <div className="row-head">
              <h2>Vol.{vol} {vol === 1 ? '第1ポジションからポジション・プレイへ' : '指板全体とコード、即興へ'}</h2>
              <p>{units.filter((u) => unitState(s, u.id).done).length} / {units.length} 終了</p>
            </div>
            <div className="groups">
              {[...new Set(units.map((u) => u.group))].map((g) => (
                <div key={g}>
                  <h3>{g}</h3>
                  <ul>
                    {units.filter((u) => u.group === g).map((u) => {
                      const st = unitState(s, u.id)
                      return (
                        <li key={u.id}>
                          <a href={`#/unit/${u.id}`} className={`${st.done ? 'done' : ''}${u.id === unit.id ? ' current' : ''}`}>
                            <i aria-hidden="true">{st.done ? '✓' : ''}</i>
                            <span>{u.title}</span>
                            <small>{st.done ? '終了' : u.id === unit.id ? '学習中' : st.checks.length ? `${st.checks.length}/${u.goals.length}` : ''}</small>
                          </a>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )
      })}
      <p className="note about">
        William Leavitt 著「A Modern Method for Guitar」の学習を助ける、非公式の練習ツールです。教本の譜例や本文は含みません。単元の区切りと順序はこのアプリが組み直したもので、手元の本とは異なることがあります。
      </p>
    </>
  )
}
