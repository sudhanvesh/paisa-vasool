import assert from 'node:assert'
import fs from 'node:fs'
import { read, plan, parseBudget } from './planner.js'
const data = JSON.parse(fs.readFileSync(new URL('../public/predictions.json', import.meta.url)))
const empty = { budget:null, topics:[], avoid:[], out:[], in:[] }
assert.equal(parseBudget('we have ₹10 lakh'), 1000000)
assert.equal(parseBudget('Cut the budget to ₹6,00,000'), 600000)
let b = read('We are launching a sunscreen for college students and we have ₹10 lakh', empty).brief
let p = plan(b, data)
assert(p.picks.length && p.left >= 0 && p.picks.every(x => !x.flag))
b = read('Cut the budget to ₹6,00,000', b).brief
assert(plan(b, data).left >= 0 && b.topics.includes('skincare'))
const id = p.picks[0].id
assert(!plan(read('remove ' + id, b).brief, data).picks.some(x => x.id === id))
assert.equal(read('why not C05?', b).ask, 'C05')
console.log('all planner tests passed')
const { followUp } = await import('./answer.js')
const bb = read('sunscreen for students, ₹10 lakh', empty).brief, pp = plan(bb, data)
assert.equal(followUp('cut the budget by 2 lakh', bb, pp).budget, 800000)
assert.equal(followUp('Cut the budget to ₹6,00,000', bb, pp), null)
assert(followUp('which is best?', bb, pp).say)
assert.equal(followUp('why not C05?', bb, pp), null)
console.log('follow-up tests passed')
