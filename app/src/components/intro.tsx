import { useEffect, useState } from 'react'

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** The class for a page's opening animation. It plays when the page opens, never when its data changes. */
export function useIntro() {
  const [playing, setPlaying] = useState(() => !still())
  useEffect(() => {
    const timer = setTimeout(() => setPlaying(false), 1300)
    return () => clearTimeout(timer)
  }, [])
  return playing ? 'main intro' : 'main'
}

/** Counts up to the number a text starts with, once, when it first appears. "42,5%" keeps its decimals and unit. */
export function CountUp({ text }: { text: string }) {
  const [share, setShare] = useState(() => still() ? 1 : 0)
  useEffect(() => {
    if (still()) return
    let frame = 0
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start) / 800)
      setShare(1 - (1 - t) ** 3)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    // Frames stop while the tab is hidden; the timer makes sure the real number is always reached.
    const timer = setTimeout(() => setShare(1), 1300)
    return () => { cancelAnimationFrame(frame); clearTimeout(timer) }
  }, [])
  const match = share < 1 && text.match(/^([\d.]+)(?:,(\d+))?(.*)$/)
  if (!match) return text
  const digits = match[2]?.length ?? 0, value = Number(`${match[1]!.replaceAll('.', '')}.${match[2] ?? 0}`)
  return new Intl.NumberFormat('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value * share) + match[3]
}
