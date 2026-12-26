/** Web Audio だけで完結する音源と、先読み型のトランスポート。 */
let ctx: AudioContext | null = null
let master: GainNode
const plucks = new Map<number, AudioBuffer>()

export function audio(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext()
    const comp = ctx.createDynamicsCompressor()
    master = ctx.createGain()
    master.gain.value = 0.8
    master.connect(comp).connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Karplus–Strong 法で弦の音を合成し、音高ごとに使い回す */
function pluckBuffer(midi: number): AudioBuffer {
  const cached = plucks.get(midi)
  if (cached) return cached
  const ac = audio()
  const sr = ac.sampleRate
  const freq = 440 * 2 ** ((midi - 69) / 12)
  const period = sr / freq
  const n = Math.floor(period - 0.5)
  const frac = period - 0.5 - n // 小数遅延で音程のずれを抑える
  const len = Math.floor(sr * 2.4)
  const buf = ac.createBuffer(1, len, sr)
  const out = buf.getChannelData(0)
  const line = new Float32Array(n + 1)
  let smooth = 0
  for (let i = 0; i <= n; i++) {
    smooth += 0.55 * (Math.random() * 2 - 1 - smooth)
    line[i] = smooth
  }
  const decay = 0.5 * Math.min(0.9992, 0.994 + (midi - 40) * 0.00012)
  let prev = 0
  for (let i = 0, p = 0; i < len; i++) {
    const a = line[p]
    const b = line[(p + 1) % (n + 1)]
    const cur = b * (1 - frac) + a * frac
    out[i] = cur
    line[p] = decay * (cur + prev)
    prev = cur
    p = (p + 1) % (n + 1)
  }
  let peak = 0
  for (const v of out) peak = Math.max(peak, Math.abs(v))
  const fade = sr * 0.3
  for (let i = 0; i < len; i++) out[i] *= (0.8 / peak) * Math.min(1, (len - i) / fade)
  plucks.set(midi, buf)
  return buf
}

export function pluck(midi: number, time = 0, seconds = 1.5, gain = 0.5) {
  const ac = audio()
  const t = Math.max(time, ac.currentTime)
  const src = ac.createBufferSource()
  src.buffer = pluckBuffer(midi)
  const g = ac.createGain()
  g.gain.setValueAtTime(gain, t)
  g.gain.setValueAtTime(gain, t + Math.max(0.03, seconds - 0.04))
  g.gain.linearRampToValueAtTime(0, t + Math.max(0.05, seconds + 0.03))
  src.connect(g).connect(master)
  src.start(t)
  src.stop(t + seconds + 0.1)
  track(src)
}

export function strum(midis: number[], time = 0, seconds = 1, up = false, gain = 0.3) {
  const order = up ? [...midis].reverse() : midis
  const t = Math.max(time, audio().currentTime)
  order.forEach((m, i) => pluck(m, t + i * 0.012, seconds, gain))
}

export function click(time = 0, strong = false, gain = 0.35) {
  const ac = audio()
  const t = Math.max(time, ac.currentTime)
  const o = ac.createOscillator()
  const g = ac.createGain()
  o.frequency.value = strong ? 1760 : 1175
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + 0.06)
  track(o)
}

/** 予約済みの音。停止時にまとめて消す */
const live = new Set<AudioScheduledSourceNode>()
function track(n: AudioScheduledSourceNode) {
  live.add(n)
  n.onended = () => live.delete(n)
}
function silence() {
  for (const n of live) {
    try {
      n.stop()
    } catch {
      /* 既に停止済み */
    }
  }
  live.clear()
}

export interface TransportEvent {
  beat: number // 負の拍はカウントイン(最初の1回だけ)
  play?: (time: number, secondsPerBeat: number) => void
  ui?: () => void
}
export interface TransportOptions {
  events: TransportEvent[]
  length: number // 拍数
  loop: boolean
  bpm: () => number // 再生中の変更が次の音から効く
  onLoop?: (count: number) => void
  onStop?: () => void
}

let current: { stop: () => void } | null = null
export const stopAll = () => current?.stop()

/** 同時に鳴るトランスポートは 1 つだけ。新しく始めると前のものは止まる */
export function play(o: TransportOptions): () => void {
  stopAll()
  silence()
  const ac = audio()
  const events = [...o.events].sort((a, b) => a.beat - b.beat)
  const loopFrom = events.findIndex((e) => e.beat >= 0)
  if (loopFrom < 0) return () => {}
  let i = 0
  let beat = Math.min(0, events[0].beat)
  let time = ac.currentTime + 0.1
  let loops = 0
  let ended = false
  const ui: { time: number; fn: () => void }[] = []

  const tick = () => {
    while (!ended && time < ac.currentTime + 0.15) {
      const spb = 60 / o.bpm()
      if (i < events.length) {
        const e = events[i]
        const at = time + (e.beat - beat) * spb
        if (at > ac.currentTime + 0.15) break
        time = at
        beat = e.beat
        e.play?.(time, spb)
        if (e.ui) ui.push({ time, fn: e.ui })
        i++
      } else {
        const at = time + (o.length - beat) * spb
        if (at > ac.currentTime + 0.15) break
        time = at
        beat = 0
        if (!o.loop) {
          ended = true
          ui.push({ time, fn: stop })
        } else {
          loops++
          i = loopFrom
          const n = loops
          if (o.onLoop) ui.push({ time, fn: () => o.onLoop!(n) })
        }
      }
    }
    while (ui.length && ui[0].time <= ac.currentTime) ui.shift()!.fn()
  }
  const timer = setInterval(tick, 20)
  const self = { stop }
  function stop() {
    if (current !== self) return
    current = null
    clearInterval(timer)
    ui.length = 0
    silence()
    o.onStop?.()
  }
  current = self
  tick()
  return stop
}
