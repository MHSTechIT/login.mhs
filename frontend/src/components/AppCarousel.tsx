import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'

export interface CarouselItem {
  key: string
  name: string
  desc: string
  url: string
  icon: string
  color: string
  allowed: boolean
}

function Card({ it }: { it: CarouselItem }) {
  return (
    <div
      className={'cf-card' + (it.allowed ? '' : ' locked')}
      style={{ background: `linear-gradient(150deg, ${it.color} 0%, #2a0a4a 100%)` }}
    >
      <i className={`bx ${it.icon} cf-icon`} />
      {it.allowed ? (
        <span className="cf-badge open">OPEN</span>
      ) : (
        <span className="cf-badge lock"><i className="bx bx-lock-alt" /></span>
      )}
      <h5>{it.name}</h5>
      <div className="cf-desc">{it.desc}</div>
    </div>
  )
}

export default function AppCarousel({
  items,
  onOpen,
}: {
  items: CarouselItem[]
  onOpen: (it: CarouselItem) => void
}) {
  const [active, setActive] = useState(() => {
    const i = items.findIndex((x) => x.allowed)
    return i >= 0 ? i : 0
  })

  const clamp = useCallback((i: number) => Math.max(0, Math.min(items.length - 1, i)), [items.length])
  const prev = useCallback(() => setActive((a) => clamp(a - 1)), [clamp])
  const next = useCallback(() => setActive((a) => clamp(a + 1)), [clamp])

  // Scroll / trackpad → move next / previous (throttled).
  const wheelLock = useRef(false)
  const onWheel = (e: React.WheelEvent) => {
    if (wheelLock.current) return
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
    if (d === 0) return
    wheelLock.current = true
    if (d > 0) next()
    else prev()
    setTimeout(() => { wheelLock.current = false }, 280)
  }

  const select = (i: number) => {
    if (i === active) {
      const it = items[i]
      if (it.allowed) onOpen(it)
      return
    }
    setActive(i)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'ArrowRight') next()
      else if (e.key === 'Enter' && items[active]?.allowed) onOpen(items[active])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, items, prev, next, onOpen])

  return (
    <div className="coverflow" onWheel={onWheel}>
      <div className="cf-stage">
        {items.map((it, i) => {
          const offset = i - active
          const abs = Math.abs(offset)
          const sign = Math.sign(offset)
          const rotate = offset === 0 ? 0 : sign < 0 ? 45 : -45
          const x = offset * 128
          const scale = Math.max(0.7, 1 - abs * 0.15)
          const style: CSSProperties = {
            // per-item perspective() (not container preserve-3d) → reliable click hit-testing
            transform: `translateX(${x}px) scale(${scale}) perspective(900px) rotateY(${rotate}deg)`,
            zIndex: 100 - abs,
            opacity: abs > 2 ? 0 : 1,
            pointerEvents: abs > 2 ? 'none' : 'auto',
          }
          return (
            <div className="cf-item" style={style} key={it.key} onClick={() => select(i)}>
              <Card it={it} />
              <div className="cf-reflection" aria-hidden="true">
                <Card it={it} />
              </div>
            </div>
          )
        })}
      </div>

    </div>
  )
}
