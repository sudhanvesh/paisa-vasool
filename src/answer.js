// Answers follow-up questions using only figures from the current plan.
import { parseBudget } from './planner.js'
const n = x => Math.round(x).toLocaleString('en-IN')

export function followUp(msg, brief, result) {
  if (!result) return null
  const t = msg.toLowerCase()
  const id = t.match(/\bc\d{2}\b/)?.[0].toUpperCase()
  const pick = result.picks.find(p => p.id === id)
  const amount = parseBudget(t)
  const up = /increase|raise|add|more/.test(t), down = /cut|reduce|lower|less|decrease/.test(t)
  if (amount && /\bby\b|more|extra/.test(t) && (up || down))
    return { budget: Math.max(brief.budget + (down ? -amount : amount), 0) }
  if (!amount && /half/.test(t)) return { budget: brief.budget / 2 }
  if (!amount && /double/.test(t)) return { budget: brief.budget * 2 }
  if (pick && /why|how|tell|about/.test(t) && !/why not/.test(t))
    return { say: `${id} is in because of its value per rupee: ${n(pick.mid)} expected views a post (${n(pick.low)} to ${n(pick.high)}) for ₹${n(pick.price)}.` }
  if (amount || id) return null
  const best = [...result.picks].sort((a, b) => b.value - a.value)[0]
  if (!best) return null
  if (/best|top|strongest/.test(t)) return { say: `${best.id} gives the most value per rupee: ${n(best.mid)} expected views a post for ₹${n(best.price)}.` }
  if (/risk|wrong|sure|confiden|trust/.test(t)) return { say: `The low case adds up to ${n(result.low)} views against an expected ${n(result.mid)}. Short creator histories and fading topics could prove this wrong.` }
  if (/view|reach|expect|result/.test(t)) return { say: `Expected views are ${n(result.mid)}. Adding each pick's lows and highs gives ${n(result.low)} to ${n(result.high)}.` }
  if (/why|explain|how/.test(t)) return { say: `I ranked matching creators by cautious views per rupee, adjusted for topic trend, and held back flagged ones. Ask "why C.." about any pick.` }
  if (/thank|great|good|ok\b|okay|nice/.test(t)) return { say: 'Glad it helps. You can approve the plan or keep pushing back.' }
  return null
}
export const HELP = 'I did not catch that. Try "which is best?", "what are the risks?", "cut by 2 lakh", "avoid food" or "why not C05?".'
