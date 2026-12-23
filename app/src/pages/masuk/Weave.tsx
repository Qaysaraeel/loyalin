import { useEffect, useRef } from 'react'
import { still } from '../../components/intro'

/** The landing page's footer pattern: two woven ribbons of fine lines that drift slowly, about 30 times a second. */
export default function Weave({ colours }: { colours: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null), clock = useRef(8)
  useEffect(() => {
    const canvas = ref.current!, g = canvas.getContext('2d')
    if (!g) return
    let last = 0, frame = 0
    function draw() {
      const time = clock.current
      const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2)
      if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d) }
      g!.setTransform(d, 0, 0, d, 0, 0)
      g!.clearRect(0, 0, w, h)
      const lines = w < 760 ? 18 : 30, step = w < 760 ? 10 : 14
      for (const [mid, direction, alpha] of [[.36, 1, .34], [.72, -1, .22]] as const) {
        const ink = g!.createLinearGradient(0, 0, w, 0)
        ink.addColorStop(0, colours[1]); ink.addColorStop(.55, colours[2]); ink.addColorStop(1, colours[3])
        g!.strokeStyle = ink
        g!.globalAlpha = alpha
        for (let i = 0; i < lines; i++) {
          const v = i / (lines - 1) * 2 - 1
          g!.beginPath()
          for (let x = -step; x <= w + step; x += step) {
            const u = x / 900 * direction
            g!.lineTo(x, h * (mid + .17 * Math.sin(u * 2.1 + time * .16 + v * .55) + .27 * v * Math.cos(u * 3.4 - time * .12 + v * .35)))
          }
          g!.stroke()
        }
      }
    }
    function run(now: number) {
      frame = requestAnimationFrame(run)
      if (now - last < 32) return
      clock.current += Math.min(now - last, 100) / 1000
      last = now
      draw()
    }
    const resized = new ResizeObserver(draw)
    resized.observe(canvas)
    if (!still()) frame = requestAnimationFrame(run)
    return () => { cancelAnimationFrame(frame); resized.disconnect() }
  }, [colours])
  return <canvas ref={ref} className="masuk-weave" aria-hidden="true" />
}
