import { expect, it } from 'vitest'
import { parseState, streak } from './store'

it('壊れたデータや他形式の JSON は受け付けない', () => {
  expect(parseState('')).toBeNull()
  expect(parseState('{"a":1}')).toBeNull()
  const s = parseState('{"version":1,"units":{"x":{"done":true}},"sessions":[{"at":"nope","seconds":1},3],"dailyGoal":-1}')!
  expect(s.units.x).toEqual({ checks: [], done: true, pages: '', memo: '' })
  expect(s.sessions).toEqual([])
  expect(s.dailyGoal).toBe(30)
})

it('連続日数: 今日まだでも昨日までの記録は途切れない', () => {
  const on = (d: number) => ({ at: new Date(2026, 0, d, 12).toISOString(), seconds: 600, unit: null })
  expect(streak([on(8), on(9)], new Date(2026, 0, 10, 9))).toBe(2)
  expect(streak([on(8), on(10)], new Date(2026, 0, 10, 20))).toBe(1)
  expect(streak([on(7)], new Date(2026, 0, 10))).toBe(0)
})
