import { useEffect, useRef, useState } from 'react'
import { Accidental, Articulation, Beam, Dot, Formatter, Renderer, Stave, StaveNote, StaveTie, TabNote, TabStave, Tuplet, Voice } from 'vexflow'
import type { Exercise, ScoreNote } from '../theory/exercises'
import { stringNumber, writtenOctave } from '../theory/notes'

interface Props {
  exercise: Exercise
  keySignature: string // メジャー・キー名
  tab: boolean
  picks: boolean
  active: number | null // 曲頭からの音符番号
}

const vexKey = (name: string, midi: number) => `${name.toLowerCase()}/${writtenOctave(name, midi)}`
const VEX_DUR = { w: 'w', hd: 'hd', h: 'h', qd: 'qd', q: 'q', '8': '8', '16': '16' } as const

/** 五線(と TAB)を描く。色は CSS の currentColor に従う */
export function Score({ exercise, keySignature, tab, picks, active }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const elements = useRef<(SVGElement | undefined)[]>([])
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)))
    ro.observe(host.current!)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const el = host.current
    if (!el || width < 100) return
    el.replaceChildren()
    const { bars, beatsPerBar } = exercise
    const densest = Math.max(...bars.map((b) => b.length))
    const need = Math.max(150, densest * (densest > 12 ? 22 : 27) + 24)
    const head = 100
    const perLine = Math.max(1, Math.min(4, Math.floor((width - head) / need)))
    const lineHeight = tab ? 240 : 150
    const lines = Math.ceil(bars.length / perLine)
    // 1 小節も入らない幅では、縮めて収める
    const scale = Math.min(1, (width - 4) / (head + need))
    const W = width / scale
    const renderer = new Renderer(el as HTMLDivElement, Renderer.Backends.SVG)
    renderer.resize(width, (lines * lineHeight + 20) * scale)
    const ctx = renderer.getContext()
    ctx.scale(scale, scale)
    ctx.setFillStyle('currentColor')
    ctx.setStrokeStyle('currentColor')

    const flat: { src: ScoreNote; vex: StaveNote; line: number }[] = []
    bars.forEach((bar, b) => {
      const line = Math.floor(b / perLine)
      const col = b % perLine
      const barW = (W - head - 4) / perLine
      const x = col === 0 ? 1 : 1 + head + col * barW
      const y = line * lineHeight + 14
      const stave = new Stave(x, y, col === 0 ? barW + head : barW)
      if (col === 0) stave.addClef('treble').addKeySignature(keySignature)
      if (b === 0) stave.addTimeSignature(`${beatsPerBar}/4`)
      if (b === bars.length - 1) stave.setEndBarType(3)
      stave.setContext(ctx).draw()

      const vex = bar.map((n) => {
        const note = new StaveNote({
          keys: [n.note ? vexKey(n.note.name, n.note.midi) : 'b/4'],
          duration: VEX_DUR[n.dur] + (n.note ? '' : 'r'),
          auto_stem: true,
        })
        if (n.dur.length === 2 && n.dur.endsWith('d')) Dot.buildAndAttach([note])
        if (picks && n.pick) note.addModifier(new Articulation(n.pick === 'down' ? 'am' : 'a|').setPosition(3))
        flat.push({ src: n, vex: note, line })
        return note
      })

      // 拍ごとに連桁をまとめる
      const beams: Beam[] = []
      const tuplets: Tuplet[] = []
      const byBeat = new Map<number, StaveNote[]>()
      bar.forEach((n, i) => {
        if (n.dur !== '8' && n.dur !== '16') return
        const beat = Math.floor(n.start / 12)
        byBeat.set(beat, [...(byBeat.get(beat) ?? []), vex[i]])
      })
      for (const group of byBeat.values()) {
        const pitched = group.filter((n) => !n.isRest())
        if (pitched.length > 1 && pitched.length === group.length) beams.push(new Beam(pitched, true))
      }
      bar.forEach((n, i) => {
        if (n.triplet && Math.round(n.start / 4) % 3 === 0) tuplets.push(new Tuplet(vex.slice(i, i + 3), { location: Tuplet.LOCATION_BOTTOM }))
      })

      const voice = new Voice({ num_beats: beatsPerBar, beat_value: 4 }).setMode(Voice.Mode.SOFT).addTickables(vex)
      Accidental.applyAccidentals([voice], keySignature)
      const inner = stave.getNoteEndX() - stave.getNoteStartX() - 14
      const formatter = new Formatter().joinVoices([voice])

      // 音の高さを確定 → 連桁に合わせて符幹を伸ばす → 記号を描く、の順でないと重なる
      const fitStems = () => {
        vex.forEach((n) => n.setStave(stave))
        beams.forEach((bm) => bm.postFormat())
      }

      if (tab) {
        const tabStave = new TabStave(x, y + 112, col === 0 ? barW + head : barW)
        if (col === 0) tabStave.addClef('tab')
        tabStave.setNoteStartX(stave.getNoteStartX())
        tabStave.setContext(ctx).draw()
        const tabNotes = bar.map((n) => {
          const t = new TabNote({
            positions: [{ str: n.note ? stringNumber(n.note.string) : 3, fret: n.note && !n.tie ? n.note.fret : '' }],
            duration: VEX_DUR[n.dur],
          })
          if (n.dur.length === 2 && n.dur.endsWith('d')) Dot.buildAndAttach([t])
          return t
        })
        const tabTuplets: Tuplet[] = []
        bar.forEach((n, i) => {
          if (n.triplet && Math.round(n.start / 4) % 3 === 0) tabTuplets.push(new Tuplet(tabNotes.slice(i, i + 3)))
        })
        const tabVoice = new Voice({ num_beats: beatsPerBar, beat_value: 4 }).setMode(Voice.Mode.SOFT).addTickables(tabNotes)
        formatter.joinVoices([tabVoice]).format([voice, tabVoice], inner)
        fitStems()
        voice.draw(ctx, stave)
        tabNotes.forEach((t, i) => {
          t.setStave(tabStave)
          if (bar[i].note && !bar[i].tie) t.setContext(ctx).draw()
        })
      } else {
        formatter.format([voice], inner)
        fitStems()
        voice.draw(ctx, stave)
      }
      beams.forEach((bm) => bm.setContext(ctx).draw())
      tuplets.forEach((t) => t.setContext(ctx).draw())
    })

    flat.forEach((n, i) => {
      if (!n.src.tie || i === 0) return
      const prev = flat[i - 1]
      const tie = (a: StaveNote | null, z: StaveNote | null) =>
        new StaveTie({ first_note: a as StaveNote, last_note: z as StaveNote, first_indices: [0], last_indices: [0] }).setContext(ctx).draw()
      if (prev.line === n.line) tie(prev.vex, n.vex)
      else {
        tie(prev.vex, null)
        tie(null, n.vex)
      }
    })
    elements.current = flat.map((n) => n.vex.getSVGElement() as SVGElement | undefined)
  }, [exercise, keySignature, tab, picks, width])

  useEffect(() => {
    if (active === null) return
    const el = elements.current[active]
    el?.classList.add('now')
    // 長い譜面では、弾いている段が画面から外れたら追いかける
    const box = el?.getBoundingClientRect()
    if (el && box && (box.top < 80 || box.bottom > innerHeight - 60)) el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    return () => el?.classList.remove('now')
  }, [active, exercise, width, tab, picks])

  return <div className="score" ref={host} role="img" aria-label="練習譜" />
}

/** 読譜クイズ用の 1 音だけの五線 */
export function SingleNote({ name, midi, keySignature }: { name: string; midi: number; keySignature: string }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = host.current!
    el.replaceChildren()
    const r = new Renderer(el, Renderer.Backends.SVG)
    r.resize(270, 200)
    const ctx = r.getContext()
    ctx.scale(1.25, 1.25)
    ctx.setFillStyle('currentColor')
    ctx.setStrokeStyle('currentColor')
    const stave = new Stave(2, 25, 210).addClef('treble').addKeySignature(keySignature)
    stave.setContext(ctx).draw()
    const note = new StaveNote({ keys: [vexKey(name, midi)], duration: 'w' })
    const voice = new Voice({ num_beats: 4, beat_value: 4 }).addTickables([note])
    Accidental.applyAccidentals([voice], keySignature)
    new Formatter().joinVoices([voice]).format([voice], 60)
    voice.draw(ctx, stave)
  }, [name, midi, keySignature])
  return <div ref={host} className="single-note" role="img" aria-label="この音はどこ?" />
}
