import { useEffect, useRef, useState } from 'react'
import { plan } from './planner.js'

// Number that rolls to its new value.
export function CountUp({ value, format }) {
  const [shown, setShown] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    let id; const start = performance.now(), a = from.current
    const tick = now => {
      const k = Math.min(Math.max((now - start) / 700, 0), 1), v = a + (value - a) * (1 - (1 - k) ** 3)
      from.current = v; setShown(v); if (k < 1) id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [value])
  return format(shown)
}

export const Confetti = () => <div className="confetti" aria-hidden="true">
  {Array.from({ length:40 }, (_, i) => <i key={i} style={{ left:`${(i * 37) % 100}%`, animationDelay:`${(i % 10) * .08}s`,
    background:['#ffd23f','#6a2cff','#e2568c','#0f9fc4'][i % 4] }} />)}</div>

// Says what changed between two plans, using planner figures only.
export function changes(before, after, data) {
  const a = plan(before, data), b = plan(after, data)
  const ids = p => p.picks.map(x => x.id)
  const added = ids(b).filter(x => !ids(a).includes(x)), gone = ids(a).filter(x => !ids(b).includes(x))
  const diff = Math.round(b.mid - a.mid)
  return [added.length && `In: ${added.join(', ')}.`, gone.length && `Out: ${gone.join(', ')}.`,
    diff ? `Expected views ${diff > 0 ? 'up' : 'down'} by ${Math.abs(diff).toLocaleString('en-IN')}.` : 'Expected views stay the same.'].filter(Boolean).join(' ')
}
