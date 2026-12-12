import { useEffect, useRef } from 'react'

export default function Hist({ h }) {
  const r = useRef()
  useEffect(() => {
    const x = r.current.getContext('2d')
    x.clearRect(0, 0, 96, 40)
    const m = Math.max(1, ...h)
    x.fillStyle = 'rgba(255,255,255,.85)'
    h.forEach((v, i) => {
      const t = Math.sqrt(v / m) * 38
      x.fillRect(i * 2, 40 - t, 2, t)
    })
  }, [h])
  return <canvas ref={r} width="96" height="40" className="hist" aria-label="Histogram" />
}