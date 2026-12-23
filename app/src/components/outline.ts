import { useEffect, useRef } from 'react'

type Points = [x: number, y: number, radius: number][]

/** Cuts `shape` to an outline drawn for the real size of `box`, again whenever that size changes. */
export function useOutline<Box extends HTMLElement = HTMLDivElement>(points: (width: number, height: number) => Points) {
  const box = useRef<Box>(null), shape = useRef<HTMLElement>(null)
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (!box.current) return // the page is closing
      const { offsetWidth, offsetHeight } = box.current
      if (offsetWidth) shape.current!.style.clipPath = smoothOutline(points(offsetWidth, offsetHeight))
    })
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [points])
  return { box, shape }
}

/** A CSS path() with smooth corners, from [x, y, radius] points in real pixels so it never stretches with the card. */
function smoothOutline(points: Points) {
  const f = (n: number) => n.toFixed(1)
  const parts = points.map(([cx, cy, radius], i) => {
    const near = ([ax, ay]: Points[number]) => {
      const length = Math.hypot(ax - cx, ay - cy), t = Math.min(radius, length / 2) / length
      return [cx + (ax - cx) * t, cy + (ay - cy) * t] as const
    }
    const [sx, sy] = near(points.at(i - 1)!), [ex, ey] = near(points[(i + 1) % points.length]!)
    const c = (a: number, b: number) => f(a + (b - a) * .62)
    return `${i ? 'L' : 'M'}${f(sx)} ${f(sy)}C${c(sx, cx)} ${c(sy, cy)} ${c(ex, cx)} ${c(ey, cy)} ${f(ex)} ${f(ey)}`
  })
  return `path("${parts.join('')}Z")`
}
