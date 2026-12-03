import { useEffect, useRef } from 'react'

/**
 * Ambient seasonal snowfall overlay rendered on a high-DPI HTML5 canvas.
 * Adapts particle palette to light/dark themes and respects reduced-motion preferences.
 */
export function Snowfall({ theme = 'dark' }) {
  const canvasRef = useRef(null)
  const themeRef = useRef(theme)

  useEffect(() => {
    themeRef.current = theme
  }, [theme])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotionQuery.matches) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId = null
    let width = window.innerWidth
    let height = window.innerHeight
    let windTarget = 0
    let windCurrent = 0
    let lastTime = performance.now()

    const createFlake = (randomY = false) => {
      // Three depth tiers for subtle parallax feel: far (0), mid (1), near (2)
      const layerRoll = Math.random()
      const layer = layerRoll < 0.5 ? 0 : layerRoll < 0.85 ? 1 : 2

      const radius =
        layer === 0
          ? 0.9 + Math.random() * 0.9
          : layer === 1
            ? 1.6 + Math.random() * 1.2
            : 2.8 + Math.random() * 1.4

      const speedY =
        layer === 0
          ? 24 + Math.random() * 18
          : layer === 1
            ? 42 + Math.random() * 24
            : 64 + Math.random() * 28

      const opacity =
        layer === 0
          ? 0.28 + Math.random() * 0.22
          : layer === 1
            ? 0.45 + Math.random() * 0.28
            : 0.35 + Math.random() * 0.25

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -radius * 3,
        radius,
        speedY,
        swayAmp: (layer + 1) * (8 + Math.random() * 10),
        swayFreq: 0.6 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        opacity,
        layer,
        // ~25% of flakes carry a subtle wintry lavender-ice tint matching portfolio palette
        tinted: Math.random() < 0.25,
      }
    }

    let flakes = []

    const initFlakes = () => {
      const targetCount = width < 640 ? 48 : width < 1024 ? 75 : 105
      flakes = Array.from({ length: targetCount }, () => createFlake(true))
    }

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      initFlakes()
    }

    const handleMouseMove = (e) => {
      const normalizedX = (e.clientX / Math.max(width, 1)) * 2 - 1
      windTarget = normalizedX * 18
    }

    const render = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height)
        windCurrent += (windTarget - windCurrent) * Math.min(dt * 2.5, 1)
        const isDark = themeRef.current !== 'light'

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i]
          f.phase += f.swayFreq * dt
          f.y += f.speedY * dt
          f.x += (Math.sin(f.phase) * f.swayAmp + windCurrent * (0.4 + f.layer * 0.35)) * dt

          // Wrap horizontally smoothly
          if (f.x > width + 16) f.x = -16
          else if (f.x < -16) f.x = width + 16

          // Respawn at top when passing bottom edge
          if (f.y > height + 16) {
            flakes[i] = createFlake(false)
            continue
          }

          const rgb = isDark
            ? f.tinted
              ? '216, 198, 255'
              : '255, 255, 255'
            : f.tinted
              ? '125, 82, 253'
              : '148, 163, 184'

          if (f.layer === 2) {
            // Soft bokeh glow for near-camera flakes
            const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 2.1)
            grad.addColorStop(0, `rgba(${rgb}, ${f.opacity})`)
            grad.addColorStop(0.5, `rgba(${rgb}, ${f.opacity * 0.45})`)
            grad.addColorStop(1, `rgba(${rgb}, 0)`)
            ctx.fillStyle = grad
            ctx.beginPath()
            ctx.arc(f.x, f.y, f.radius * 2.1, 0, Math.PI * 2)
            ctx.fill()
          } else {
            ctx.fillStyle = `rgba(${rgb}, ${f.opacity})`
            ctx.beginPath()
            ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }

      animationFrameId = requestAnimationFrame(render)
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    animationFrameId = requestAnimationFrame(render)

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resizeCanvas)
      window.removeEventListener('mousemove', handleMouseMove)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20"
    />
  )
}

export default Snowfall
