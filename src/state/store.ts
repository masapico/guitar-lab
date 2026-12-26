/** 学習記録。すべてこのブラウザの localStorage に保存する。 */
import { useSyncExternalStore } from 'react'

export interface UnitState {
  checks: number[] // 達成した到達目標の番号
  done: boolean
  pages: string // 手元の教本のページ
  memo: string
}
export interface Session {
  at: string // ISO
  seconds: number
  unit: string | null
}
export interface QuizStat {
  right: number
  total: number
}
export interface AppState {
  version: 1
  currentUnit: string
  units: Record<string, UnitState>
  sessions: Session[]
  quiz: Record<string, QuizStat>
  tempos: Record<string, number> // 練習譜の設定ごとの到達テンポ
  dailyGoal: number // 分
  timerStart: number | null
}

const KEY = 'guitar-lab'
const initial: AppState = {
  version: 1,
  currentUnit: 'v1-01',
  units: {},
  sessions: [],
  quiz: {},
  tempos: {},
  dailyGoal: 30,
  timerStart: null,
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** 読み込んだ JSON を検査し、壊れた項目は初期値に戻す。形が違えば null */
export function parseState(raw: string): AppState | null {
  try {
    const d: unknown = JSON.parse(raw)
    if (!isRecord(d) || d.version !== 1) return null
    const units: AppState['units'] = {}
    if (isRecord(d.units))
      for (const [id, u] of Object.entries(d.units))
        if (isRecord(u))
          units[id] = {
            checks: Array.isArray(u.checks) ? u.checks.filter((n): n is number => typeof n === 'number') : [],
            done: u.done === true,
            pages: typeof u.pages === 'string' ? u.pages : '',
            memo: typeof u.memo === 'string' ? u.memo : '',
          }
    const quiz: AppState['quiz'] = {}
    if (isRecord(d.quiz))
      for (const [id, s] of Object.entries(d.quiz))
        if (isRecord(s) && typeof s.right === 'number' && typeof s.total === 'number') quiz[id] = { right: s.right, total: s.total }
    const tempos: AppState['tempos'] = {}
    if (isRecord(d.tempos)) for (const [id, n] of Object.entries(d.tempos)) if (typeof n === 'number') tempos[id] = n
    return {
      version: 1,
      currentUnit: typeof d.currentUnit === 'string' ? d.currentUnit : initial.currentUnit,
      units,
      quiz,
      tempos,
      sessions: Array.isArray(d.sessions)
        ? d.sessions.flatMap((s: unknown) =>
            isRecord(s) && typeof s.at === 'string' && !Number.isNaN(Date.parse(s.at)) && typeof s.seconds === 'number'
              ? [{ at: s.at, seconds: s.seconds, unit: typeof s.unit === 'string' ? s.unit : null }]
              : [],
          )
        : [],
      dailyGoal: typeof d.dailyGoal === 'number' && d.dailyGoal > 0 ? d.dailyGoal : 30,
      timerStart: typeof d.timerStart === 'number' ? d.timerStart : null,
    }
  } catch {
    return null
  }
}

const load = () => {
  try {
    return parseState(localStorage.getItem(KEY) ?? '') ?? initial
  } catch {
    return initial
  }
}

let state = load()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = load()
      emit()
    }
  })

export const getState = () => state
export function setState(patch: (s: AppState) => Partial<AppState>) {
  state = { ...state, ...patch(state) }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* 保存できない環境でも操作は続けられる */
  }
  emit()
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useStore = () => useSyncExternalStore(subscribe, getState)

const blank: UnitState = { checks: [], done: false, pages: '', memo: '' }
export const unitState = (s: AppState, id: string) => s.units[id] ?? blank
export const updateUnit = (id: string, patch: Partial<UnitState>) =>
  setState((s) => ({ units: { ...s.units, [id]: { ...unitState(s, id), ...patch } } }))

export const recordAnswer = (mode: string, right: boolean) =>
  setState((s) => {
    const q = s.quiz[mode] ?? { right: 0, total: 0 }
    return { quiz: { ...s.quiz, [mode]: { right: q.right + (right ? 1 : 0), total: q.total + 1 } } }
  })

export const startTimer = () => setState(() => ({ timerStart: Date.now() }))
/** 10 秒未満は押し間違いとみなして記録しない。止め忘れは 3 時間で打ち切る */
export const stopTimer = () =>
  setState((s) => {
    if (!s.timerStart) return {}
    const seconds = Math.min(3 * 3600, Math.round((Date.now() - s.timerStart) / 1000))
    return {
      timerStart: null,
      sessions:
        seconds < 10 ? s.sessions : [...s.sessions, { at: new Date(s.timerStart).toISOString(), seconds, unit: s.currentUnit }],
    }
  })

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function minutesByDay(sessions: Session[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const s of sessions) {
    const k = dayKey(new Date(s.at))
    m.set(k, (m.get(k) ?? 0) + s.seconds / 60)
  }
  return m
}

/** 今日(まだなら昨日)から遡って続いている日数 */
export function streak(sessions: Session[], today = new Date()): number {
  const days = minutesByDay(sessions)
  const d = new Date(today)
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (days.has(dayKey(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}
