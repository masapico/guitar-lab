import { useCallback, useEffect, useRef, useState } from 'react'
import { play, stopAll, type TransportOptions } from './engine'

/** 画面ごとの再生状態。離れると自動で止まる */
export function usePlayer(bpm: number) {
  const [playing, setPlaying] = useState(false)
  const live = useRef(bpm)
  live.current = bpm
  const stopRef = useRef<() => void>(() => {})

  const start = useCallback((o: Omit<TransportOptions, 'bpm'>) => {
    stopRef.current = play({
      ...o,
      bpm: () => live.current,
      onStop: () => {
        setPlaying(false)
        o.onStop?.()
      },
    })
    setPlaying(true)
  }, [])
  const stop = useCallback(() => stopRef.current(), [])
  useEffect(() => () => stopAll(), [])
  return { playing, start, stop }
}
