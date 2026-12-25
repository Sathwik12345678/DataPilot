import { useEffect, useRef } from "react"

export default function GalaxyField() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!context) return

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const pointer = { x: -1000, y: -1000 }
    let stars = []
    let frame = 0
    let width = 0
    let height = 0

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      const count = Math.min(115, Math.max(48, Math.round(width * height / 12500)))
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.3 + 0.35,
        drift: Math.random() * 0.11 + 0.025,
        phase: Math.random() * Math.PI * 2,
      }))
      draw(0)
    }

    const draw = (time) => {
      context.clearRect(0, 0, width, height)
      for (const star of stars) {
        const dx = pointer.x - star.x
        const dy = pointer.y - star.y
        const distance = Math.hypot(dx, dy)
        const influence = motion.matches ? 0 : Math.max(0, 1 - distance / 180)
        const glow = motion.matches ? 0.6 : 0.48 + Math.sin(time * 0.0015 + star.phase) * 0.22
        context.beginPath()
        context.arc(star.x + dx * influence * 0.055, star.y + dy * influence * 0.055, star.radius + influence * 0.9, 0, Math.PI * 2)
        context.fillStyle = `rgba(168, 181, 255, ${Math.min(0.94, glow + influence * 0.38)})`
        context.fill()
        if (!motion.matches) {
          star.y += star.drift
          if (star.y > height + 2) star.y = -2
        }
      }
    }

    const tick = (time) => {
      draw(time)
      frame = window.requestAnimationFrame(tick)
    }
    const syncAnimation = () => {
      window.cancelAnimationFrame(frame)
      if (motion.matches || document.hidden) {
        draw(0)
      } else {
        frame = window.requestAnimationFrame(tick)
      }
    }
    const move = (event) => { pointer.x = event.clientX; pointer.y = event.clientY }
    const leave = (event) => {
      if (event.relatedTarget) return
      pointer.x = -1000
      pointer.y = -1000
    }
    resize()
    syncAnimation()
    window.addEventListener("resize", resize)
    window.addEventListener("pointermove", move, { passive: true })
    window.addEventListener("pointerout", leave)
    document.addEventListener("visibilitychange", syncAnimation)
    motion.addEventListener("change", syncAnimation)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener("resize", resize)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerout", leave)
      document.removeEventListener("visibilitychange", syncAnimation)
      motion.removeEventListener("change", syncAnimation)
    }
  }, [])

  return <canvas ref={canvasRef} className="galaxy-field" aria-hidden="true" />
}
