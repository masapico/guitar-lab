import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { keysFor, pretty, SCALES, type ScaleId } from '../theory/notes'

export function Select<T extends string | number>({ label, value, options, onChange }: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={String(value)} onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value)!.value)}>
        {options.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
      </select>
    </div>
  )
}

export const KeySelect = ({ value, scale, onChange }: { value: string; scale: ScaleId; onChange: (k: string) => void }) => (
  <Select label="キー" value={value} onChange={onChange} options={keysFor(scale).map((k) => ({ value: k, label: pretty(k) }))} />
)
export const ScaleSelect = ({ value, onChange }: { value: ScaleId; onChange: (s: ScaleId) => void }) => (
  <Select label="スケール" value={value} onChange={onChange} options={Object.values(SCALES).map((s) => ({ value: s.id, label: s.label }))} />
)
export const PositionSelect = ({ value, onChange }: { value: number; onChange: (p: number) => void }) => (
  <Select
    label="ポジション"
    value={value}
    onChange={onChange}
    options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: i === 0 ? '第1(開放弦)' : `第${i + 1}` }))}
  />
)

export function Segments<T extends string>({ label, value, options, onChange }: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

export const Toggle = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <label className="toggle">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span>{label}</span>
  </label>
)

export const clampBpm = (n: number) => Math.min(240, Math.max(30, Math.round(n)))

export function Tempo({ bpm, onChange }: { bpm: number; onChange: (n: number) => void }) {
  const taps = useRef<number[]>([])
  const id = useId()
  const tap = () => {
    const now = performance.now()
    if (now - (taps.current.at(-1) ?? 0) > 2000) taps.current = []
    taps.current = [...taps.current.slice(-5), now]
    const t = taps.current
    if (t.length > 1) onChange(clampBpm((60000 * (t.length - 1)) / (t[t.length - 1] - t[0])))
  }
  return (
    <div className="tempo">
      <label htmlFor={id}>テンポ</label>
      <button type="button" className="square" aria-label="テンポを4下げる" onClick={() => onChange(clampBpm(bpm - 4))}>−</button>
      <output>{bpm}</output>
      <button type="button" className="square" aria-label="テンポを4上げる" onClick={() => onChange(clampBpm(bpm + 4))}>+</button>
      <input id={id} type="range" min={30} max={240} value={bpm} onChange={(e) => onChange(Number(e.target.value))} />
      <button type="button" className="quiet" onClick={tap}>タップ</button>
    </div>
  )
}

/** 再生ボタン。入力欄にいるとき以外はスペースキーでも動く */
export function PlayButton({ playing, onToggle, label = '再生' }: { playing: boolean; onToggle: () => void; label?: string }) {
  const latest = useRef(onToggle)
  latest.current = onToggle
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return
      if (e.target instanceof Element && e.target.closest('input,textarea,select,button,a,[role=button]')) return
      e.preventDefault()
      latest.current()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  return (
    <button type="button" className="primary play" onClick={onToggle}>
      <svg viewBox="0 0 16 16" aria-hidden="true">{playing ? <path d="M3 3h10v10H3z" /> : <path d="M4 2l10 6-10 6z" />}</svg>
      {playing ? '停止' : label}
    </button>
  )
}

export const PageHead = ({ title, children }: { title: string; children?: ReactNode }) => (
  <header className="page-head">
    <h1>{title}</h1>
    {children && <p>{children}</p>}
  </header>
)

type Widen<T> = { [K in keyof T]: T[K] extends boolean ? boolean : T[K] extends number ? number : string }

/** ツールの設定を URL に写す。再読み込みやブックマークで同じ設定に戻れる */
export function useUrlState<D extends Record<string, string | number | boolean>>(tool: string, params: URLSearchParams, defaults: D) {
  type T = Widen<D>
  const [state, set] = useState<T>(() => {
    const s: Record<string, string | number | boolean> = { ...defaults }
    for (const k of Object.keys(defaults)) {
      const v = params.get(k)
      if (v === null) continue
      const d = defaults[k]
      if (typeof d === 'number') {
        if (Number.isFinite(Number(v))) s[k] = Number(v)
      } else s[k] = typeof d === 'boolean' ? v === '1' || v === 'true' : v
    }
    return s as T
  })
  useEffect(() => {
    const q = new URLSearchParams(Object.entries(state).map(([k, v]) => [k, v === true ? '1' : v === false ? '0' : String(v)]))
    history.replaceState(null, '', `#/${tool}?${q}`)
  }, [state, tool])
  return [state, (patch: Partial<T>) => set((s) => ({ ...s, ...patch }))] as const
}

/** URL から来た値が選択肢に無ければ既定値にする */
export const oneOf = <T extends string | number>(v: string | number, all: readonly T[], fallback: T): T =>
  all.includes(v as T) ? (v as T) : fallback
