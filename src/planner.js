const WORDS = { skincare:/sunscreen|skin|beauty|serum/, fitness:/fitness|gym|protein|sport/, food:/food|snack|drink|cafe/,
  fashion:/fashion|cloth|apparel|shoe/, tech:/tech|phone|laptop|app\b|gadget/, study:/college|student|exam|study/ }

export function parseBudget(t) {
  const s = t.toLowerCase().replace(/,/g, '')
  const l = s.match(/(\d+(?:\.\d+)?)\s*(lakhs?|lacs?|l\b|k\b)/)
  if (l) return +l[1] * (l[2] === 'k' ? 1e3 : 1e5)
  const n = s.match(/(?:₹|rs\.?|inr|budget\D{0,12})\s*(\d{4,})/)
  return n ? +n[1] : null
}

// Reads one message and returns the new brief. Handles goals and pushback.
export function read(text, brief) {
  const t = text.toLowerCase(), b = { ...brief, avoid:[...brief.avoid], out:[...brief.out], in:[...brief.in] }
  b.budget = parseBudget(t) ?? b.budget
  const ids = (t.match(/\bc\d{2}\b/g) || []).map(s => s.toUpperCase())
  if (ids.length) {
    if (/why/.test(t)) return { brief:b, ask: ids[0] }
    const drop = /remove|drop|without|exclude|avoid/.test(t)
    for (const id of ids) {
      b.in = b.in.filter(x => x !== id); b.out = b.out.filter(x => x !== id)
      ;(drop ? b.out : b.in).push(id)
    }
    return { brief:b }
  }
  const found = Object.keys(WORDS).filter(k => WORDS[k].test(t))
  if (/avoid|no |without|drop|remove/.test(t)) b.avoid = [...new Set([...b.avoid, ...found])]
  else if (found.length) { b.topics = found; b.avoid = b.avoid.filter(x => !found.includes(x)) }
  return { brief:b }
}

// Simulated price: the brief allows simulated creator prices.
export const price = c => Math.round((5000 + c.followers * 0.25) / 500) * 500

export function plan(brief, data) {
  const rows = data.creators.map(c => {
    const trend = data.trends[c.topic] ?? 1
    const fit = brief.topics.includes(c.topic)
    const forced = brief.in.includes(c.id)
    // Disagreement rule: a failed audit beats a hot trend unless the manager overrides.
    const blocked = brief.out.includes(c.id) ? 'You removed this creator'
      : forced ? null
      : brief.avoid.includes(c.topic) ? 'Topic you asked to avoid'
      : !fit ? 'Topic does not match the goal'
      : c.flag ? `Needs checking: ${c.flag}` + (trend > 1.1 ? ' (held back even though the topic is growing)' : '') : null
    // Cautious value: lean toward the low end, then weigh the trend.
    const value = (0.6 * c.mid + 0.4 * c.low) * trend / price(c)
    return { ...c, trend, forced, blocked, value, price: price(c) }
  }).sort((a, b) => b.forced - a.forced || b.value - a.value)

  let left = brief.budget
  const picks = [], passed = []
  for (const r of rows) {
    const n = r.blocked ? 0 : Math.min(2, Math.floor(Math.min(left, brief.budget * 0.3) / r.price))
    if (n) { picks.push({ ...r, n, cost: n * r.price }); left -= n * r.price }
    else passed.push({ ...r, why: r.blocked || (r.price > Math.min(left, brief.budget*.3) ? 'Costs more than the room left' : 'Lower value per rupee') })
  }
  const sum = k => picks.reduce((s, p) => s + p[k] * p.n, 0)
  return { picks, passed, left, low: sum('low'), mid: sum('mid'), high: sum('high') }
}
