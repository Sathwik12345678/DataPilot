import { useEffect, useRef, useState } from "react"

const TAU = Math.PI * 2
const FORMATION_MS = 3600

export default function GalaxyFormation() {
  const canvasRef = useRef(null)
  const [replay, setReplay] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d", { alpha: true })
    if (!context) return

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const pointer = { x: -1000, y: -1000 }
    let width = 0
    let height = 0
    let stars = []
    let frame = 0
    let visible = true
    let startedAt = performance.now()

    const draw = (now) => {
      context.clearRect(0, 0, width, height)
      const elapsed = now - startedAt
      const progress = motion.matches ? 1 : Math.min(1, Math.max(0, (elapsed - 260) / FORMATION_MS))
      const ease = 1 - Math.pow(1 - progress, 3)
      const spin = motion.matches ? 0 : Math.max(0, elapsed - FORMATION_MS) * 0.000014
      const centerX = width * 0.5
      const centerY = height * 0.5

      if (progress > 0.35) {
        const opacity = Math.min(1, (progress - 0.35) * 1.6)
        const aura = context.createRadialGradient(centerX, centerY, 3, centerX, centerY, Math.min(width, height) * 0.42)
        aura.addColorStop(0, `rgba(221, 218, 255, ${0.21 * opacity})`)
        aura.addColorStop(0.16, `rgba(125, 116, 215, ${0.17 * opacity})`)
        aura.addColorStop(0.6, `rgba(74, 84, 167, ${0.055 * opacity})`)
        aura.addColorStop(1, "rgba(20, 22, 65, 0)")
        context.fillStyle = aura
        context.fillRect(0, 0, width, height)
      }

      for (const star of stars) {
        const angle = star.angle + spin
        const targetX = Math.cos(angle) * star.radius
        const targetY = Math.sin(angle) * star.radius * 0.72
        let x = centerX + star.startX * (1 - ease) + targetX * ease
        let y = centerY + star.startY * (1 - ease) + targetY * ease
        const dx = x - pointer.x
        const dy = y - pointer.y
        const distance = Math.hypot(dx, dy)
        if (!motion.matches && distance < 115 && distance > 0) {
          const push = Math.pow(1 - distance / 115, 2) * 42
          x += dx / distance * push
          y += dy / distance * push
        }
        const twinkle = motion.matches ? 1 : 0.8 + 0.2 * Math.sin(now * 0.0018 + star.phase)
        context.beginPath()
        context.arc(x, y, star.size, 0, TAU)
        context.fillStyle = `rgba(${star.color}, ${star.alpha * twinkle})`
        context.fill()
      }
    }

    const tick = (now) => {
      draw(now)
      frame = window.requestAnimationFrame(tick)
    }
    const sync = () => {
      window.cancelAnimationFrame(frame)
      if (motion.matches || document.hidden || !visible) draw(performance.now())
      else frame = window.requestAnimationFrame(tick)
    }
    const resize = () => {
      const bounds = canvas.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      const reach = Math.min(width, height) * 0.49
      const count = Math.min(1600, Math.max(550, Math.round(width * height / 280)))
      stars = Array.from({ length: count }, (_, index) => {
        const kind = Math.random()
        const core = kind < 0.12
        const halo = kind >= 0.12 && kind < 0.22
        const radius = core ? Math.pow(Math.random(), 2) * reach * 0.24 : Math.pow(Math.random(), 0.7) * reach
        const arm = index % 2
        const spread = 0.16 + (1 - radius / reach) * 0.38
        const bright = Math.random() < 0.07
        return {
          startX: (Math.random() - 0.5) * width * 1.65,
          startY: (Math.random() - 0.5) * height * 1.65,
          radius,
          angle: halo || core ? Math.random() * TAU : arm * Math.PI + radius * 0.02 + (Math.random() - 0.5) * spread,
          size: bright ? Math.random() * 1.2 + 1.2 : Math.random() * 0.95 + 0.35,
          alpha: bright ? Math.random() * 0.18 + 0.78 : Math.random() * 0.45 + 0.38,
          color: Math.random() < 0.15 ? "136, 205, 238" : Math.random() < 0.35 ? "187, 174, 255" : "239, 238, 255",
          phase: Math.random() * TAU,
        }
      })
      sync()
    }
    const move = (event) => {
      const bounds = canvas.getBoundingClientRect()
      pointer.x = event.clientX - bounds.left
      pointer.y = event.clientY - bounds.top
    }
    const leave = () => { pointer.x = -1000; pointer.y = -1000 }
    const motionChange = () => { setReducedMotion(motion.matches); sync() }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() }, { threshold: 0.05 })
    const resizeObserver = new ResizeObserver(resize)

    resizeObserver.observe(canvas)
    observer.observe(canvas)
    canvas.addEventListener("pointermove", move, { passive: true })
    canvas.addEventListener("pointerleave", leave)
    document.addEventListener("visibilitychange", sync)
    motion.addEventListener("change", motionChange)
    resize()
    return () => {
      window.cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      observer.disconnect()
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerleave", leave)
      document.removeEventListener("visibilitychange", sync)
      motion.removeEventListener("change", motionChange)
    }
  }, [replay])

  return (
    <div className="galaxy-formation">
      <canvas ref={canvasRef} className="galaxy-formation-canvas" role="img" aria-label="Stars gather into a slowly rotating spiral galaxy" />
      <div className="galaxy-scene-caption"><div><span><i aria-hidden="true" /> DATA UNIVERSE / LIVE</span><small>{reducedMotion ? "A galaxy made of data points" : "Move your cursor through the stars"}</small></div>{!reducedMotion && <button type="button" onClick={() => setReplay((value) => value + 1)}>Reform galaxy ↻</button>}</div>
    </div>
  )
}
