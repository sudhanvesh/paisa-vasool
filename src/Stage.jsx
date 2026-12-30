import { useState } from 'react'
import { CountUp } from './effects.jsx'

const ICONS = [['🧴','Sunscreen','We are launching a sunscreen, budget ₹10 lakh'],['💪','Fitness','Protein snack for gym goers, budget ₹8 lakh'],
  ['🍔','Food','We are opening a cafe, budget ₹4 lakh'],['👟','Fashion','New shoe brand, budget ₹6 lakh'],
  ['📱','Tech','Launching a new phone, budget ₹12 lakh'],['🎓','Students','Exam prep app for students, budget ₹5 lakh']]

export const Icons = ({ run }) => <div className="icons">{ICONS.map(([icon, label, goal]) =>
  <button key={label} onClick={() => run(goal)}><span aria-hidden="true">{icon}</span>{label}</button>)}</div>

const n = x => Math.round(x).toLocaleString('en-IN')

export function Stage({ picks, colors, left }) {
  const [on, setOn] = useState(null)
  const [sim, setSim] = useState(null)
  const total = picks.reduce((s, p) => s + p.cost, 0) + left
  const active = picks.find(p => p.id === on)
  const key = picks.map(p => p.id + p.n).join()
  let start = 0
  // One random outcome per post inside each creator's range. Illustration only.
  const launch = () => setSim({ key, total: picks.reduce((s, p) =>
    s + Array.from({ length:p.n }, () => p.low + (p.high - p.low) * (Math.random() + Math.random()) / 2).reduce((a, b) => a + b, 0), 0) })
  return <section className="stage">
    <svg viewBox="0 0 42 42" role="img" aria-label="Budget share by creator">
      {picks.map((p, i) => { const share = p.cost / total * 100, offset = 25 - start; start += share
        return <circle key={p.id} cx="21" cy="21" r="15.9" fill="none" stroke={colors[i % 8]} strokeWidth={on === p.id ? 9 : 6}
          strokeDasharray={`${Math.max(share - .6, 0)} ${100 - share + .6}`} strokeDashoffset={offset}
          onMouseEnter={() => setOn(p.id)} onClick={() => setOn(p.id)} /> })}
      <text x="21" y="21">{active ? active.id : picks.length}</text>
      <text x="21" y="25.5" className="sm">{active ? '₹' + n(active.cost) : 'creators'}</text>
    </svg>
    <div>
      <div className="keys">{picks.map((p, i) => <button key={p.id} style={{ background:colors[i % 8] }}
        onMouseEnter={() => setOn(p.id)} onClick={() => setOn(p.id)}>{p.id}</button>)}</div>
      <p>{active ? `${active.id}: ${active.topic}, ${n(active.mid)} expected views a post.` : 'Hover or tap a slice to inspect a creator.'}</p>
      <button className="launch" disabled={!picks.length} onClick={launch}>🚀 Simulate a launch</button>
      {sim?.key === key && <p className="outcome"><strong><CountUp value={sim.total} format={n} /></strong> views in this random run. Simulated, not a prediction. Click again for another.</p>}
    </div>
  </section>
}
