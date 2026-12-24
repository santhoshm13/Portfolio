import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'
import './Intro.css'

export function SignalField() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let width = 0, height = 0, frame = 0, last = 0, time = 0
    let visible = false, targetX = 0, targetY = 0, x = 0, y = 0

    // Fibonacci sphere with fixed connections so the mesh rotates as one object.
    const stars = Array.from({ length: 210 }, (_, i) => {
      const latitude = 1 - (2 * i + 1) / 210
      const radius = Math.sqrt(1 - latitude ** 2)
      const angle = i * Math.PI * (3 - Math.sqrt(5))
      return { a: radius * Math.cos(angle), b: latitude, d: radius * Math.sin(angle) }
    })
    const edges = stars.flatMap((p, i) => stars.flatMap((q, j) =>
      j > i && Math.hypot(p.a - q.a, p.b - q.b, p.d - q.d) < .29 ? [[i, j]] : []
    ))

    function draw(c: CanvasRenderingContext2D) {
      c.clearRect(0, 0, width, height)
      const compact = width < 760
      const radius = Math.min(width * (compact ? .25 : .215), height * .36)
      c.fillStyle = c.strokeStyle = 'white'
      for (let i = 1; i <= width / 4; i++) {
        c.globalAlpha = .28 + .23 * Math.sin(time * 4 + i)
        const size = i % 9 ? 1 : 2
        c.fillRect((i * .618034 % 1) * width + x * 8, (i * .754878 % 1) * height + y * 8, size, size)
      }
      for (const side of [-1, 1]) {
        c.save()
        c.translate(width * (.5 + side * .466), height * (compact ? .23 : .48 + side * .08))
        c.rotate(-.36)
        const angle = side * time * .36 + x * .55
        const tilt = side * .42 + y * .48
        const points = stars.map(({ a, b, d }) => {
          const depth = d * Math.cos(angle) - a * Math.sin(angle)
          return {
            px: radius * (a * Math.cos(angle) + d * Math.sin(angle)),
            py: radius * (b * Math.cos(tilt) - depth * Math.sin(tilt)),
            z: depth * Math.cos(tilt) + b * Math.sin(tilt)
          }
        })
        c.lineWidth = .75
        for (const [i, j] of edges) {
          const p = points[i], q = points[j]
          c.globalAlpha = .045 + .21 * Math.max(0, (p.z + q.z) / 2)
          c.beginPath()
          c.moveTo(p.px, p.py)
          c.lineTo(q.px, q.py)
          c.stroke()
        }
        points.forEach(({ px, py, z }, i) => {
          c.globalAlpha = .48 + .42 * z
          c.beginPath()
          c.arc(px, py, (i % 11 ? 1.2 : 2.4) * (1 + .32 * z), 0, Math.PI * 2)
          c.fill()
        })
        // Satellite with a tapered trail along the tilted orbit.
        const orbit = radius * 1.42
        c.globalAlpha = .28
        c.beginPath()
        c.ellipse(0, 0, orbit, orbit * .28, 0, 0, Math.PI * 2)
        c.stroke()
        for (let i = 0; i < 55; i++) {
          const t = time * 1.25 + (side > 0 ? Math.PI : 0) - i * .007
          c.globalAlpha = 1 - i / 55
          c.beginPath()
          c.arc(orbit * Math.cos(t), orbit * .28 * Math.sin(t), i ? 1 : 3, 0, Math.PI * 2)
          c.fill()
        }
        c.restore()
      }
      c.globalAlpha = 1
    }
    function tick(now: number) {
      if (now - last >= 30) {
        time += Math.min(now - last, 50) * .00042
        last = now
        x += (targetX - x) * .16
        y += (targetY - y) * .16
        draw(ctx!)
      }
      frame = requestAnimationFrame(tick)
    }
    const resize = new ResizeObserver(() => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      const scale = Math.min(devicePixelRatio, 2)
      canvas.width = width * scale
      canvas.height = height * scale
      ctx.scale(scale, scale)
      draw(ctx)
    })
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(frame)
      if (visible && !reduced) frame = requestAnimationFrame(tick)
    })
    function move(event: PointerEvent) {
      if (!visible || reduced) return
      const bounds = canvas.getBoundingClientRect()
      targetX = (event.clientX - bounds.left) / bounds.width * 2 - 1
      targetY = (event.clientY - bounds.top) / bounds.height * 2 - 1
    }
    resize.observe(canvas)
    observer.observe(canvas)
    window.addEventListener('pointermove', move)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      observer.disconnect()
      window.removeEventListener('pointermove', move)
    }
  }, [reduced])
  return <canvas ref={ref} className="signal-field" aria-hidden="true" />
}
