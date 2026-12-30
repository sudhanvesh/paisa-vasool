import { useEffect, useRef, useState } from 'react'
import { read, plan } from './planner.js'
import { followUp, HELP } from './answer.js'
import { CountUp, Confetti, changes } from './effects.jsx'
import { Icons, Stage } from './Stage.jsx'
import Showcase from './Showcase.jsx'

const rs = n => '₹' + Math.round(n).toLocaleString('en-IN')
const short = n => Intl.NumberFormat('en-IN', { notation:'compact', maximumFractionDigits:1 }).format(n)
const empty = { budget:null, topics:[], avoid:[], out:[], in:[] }
const COLORS = ['#6a2cff','#0f9fc4','#e2568c','#e58a00','#168a5b','#4353c9','#9c3fb5','#c2462e']
const EXAMPLES = ['We are launching a sunscreen for college students and we have ₹10 lakh',
  'Protein snack for gym goers, budget ₹8 lakh', 'New budgeting app for students, ₹5 lakh']

export default function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [brief, setBrief] = useState(empty)
  const [text, setText] = useState('')
  const [chat, setChat] = useState([])
  const [approved, setApproved] = useState(false)
  const [home, setHome] = useState(true)
  useEffect(() => {
    const onPop = () => setHome(!window.history.state?.plan)
    onPop(); window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const openPlan = () => { if (!window.history.state?.plan) window.history.pushState({ plan:true }, ''); setHome(false) }
  useEffect(() => { fetch('/predictions.json').then(r => r.json()).then(setData).catch(() => setError(true)) }, [])
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ block:'nearest' }) }, [chat, home])
  if (error) return <p className="status">Could not load public/predictions.json. Restore the file and reload.</p>
  if (!data) return <p className="status">Loading predictions…</p>

  const result = brief.budget && brief.topics.length ? plan(brief, data) : null

  function run(msg) {
    if (!msg.trim()) return
    const extra = followUp(msg, brief, result)
    if (extra) {
      if (extra.budget !== undefined) { setBrief({ ...brief, budget:extra.budget }); setApproved(false) }
      setChat(c => [...c, { me:msg }, { bot: extra.say || `Budget is now ${rs(extra.budget)}. ${changes(brief, { ...brief, budget:extra.budget }, data)}` }]); setText(''); return
    }
    const { brief:b, ask } = read(msg, brief)
    let reply
    if (result && !ask && JSON.stringify(b) === JSON.stringify(brief)) reply = HELP
    else if (ask) {
      const p = b.budget && b.topics.length ? plan(b, data) : null
      const hit = p?.picks.find(x => x.id === ask), miss = p?.passed.find(x => x.id === ask)
      reply = hit ? `${ask} is already in the plan.` : miss ? `${ask} was left out. ${miss.why}. Say "add ${ask}" to override.` : 'I need a goal and budget first, or that ID does not exist.'
    } else {
      setBrief(b); setApproved(false)
      const had = result && b.budget && b.topics.length
      if (b.budget && b.topics.length) openPlan()
      reply = !b.budget ? 'What is the budget? For example, ₹10 lakh.'
        : !b.topics.length ? 'What are you promoting? I know skincare, fitness, food, fashion, tech and student topics.'
        : had ? `Done. ${changes(brief, b, data)}`
        : `Here is a plan for ${rs(b.budget)} across ${b.topics.join(' and ')}. Push back on anything.`
    }
    setChat(c => [...c, { me:msg }, { bot:reply }]); setText('')
  }

  const composer = <form onSubmit={e => { e.preventDefault(); run(text) }}>
    <input value={text} onChange={e => setText(e.target.value)} aria-label="Your message"
      placeholder={result ? 'Cut the budget to ₹6,00,000' : 'What are you launching, and what is the budget?'} />
    <button>{result ? 'Send' : 'Plan my spend'}</button>
  </form>

  const bar = <nav>{!home && result && <button className="back" onClick={() => window.history.back()}>← Back</button>}<b>Paisa Vasool</b>{data.simulated && <span>Demo data: creators, predictions, trends and prices are simulated</span>}</nav>

  const demo = plan(read(EXAMPLES[0], empty).brief, data)
  if (home || !result) return <div className="landing">{bar}
    <div className="top"><section className="hero">
      <h1>Every rupee, paisa vasool</h1>
      <p>Say your goal in a sentence. See who to back, how much to pay and what to expect before you spend.</p>
      <div className="strip" hidden aria-hidden="true">{COLORS.slice(0, 6).map((c, i) => <i key={c} style={{ background:c, flexGrow:[5,4,3,3,2,2][i], animationDelay:`${i * .12}s` }}>₹</i>)}</div>
      {result && <button className="resume" onClick={openPlan}>Return to your plan</button>}
      {composer}
      {chat.length > 0 && <p className="bubble bot" aria-live="polite">{chat.at(-1).bot}</p>}
      <Icons run={run} />
      <div className="chips">{EXAMPLES.map(x => <button key={x} onClick={() => run(x)}>{x}</button>)}</div>
    </section>
    <div className="ticket">
      <b>Example plan, simulated</b>
      <strong>₹10,00,000</strong>
      {demo.picks.map((p, i) => <div key={p.id}><i style={{ background:COLORS[i % 8] }} />{p.id}, {p.topic}<span>{rs(p.cost)}</span></div>)}
      <button onClick={() => run(EXAMPLES[0])}>Open this plan</button>
    </div></div>
    <section className="agents">
      <div><h3>Trend Scout</h3><p>Checks which topics are rising or cooling.</p></div>
      <div><h3>Influencer Intel</h3><p>Estimates each creator’s next post as a low-to-high range.</p></div>
      <div><h3>Campaign Auditor</h3><p>Holds back numbers that need a second look.</p></div>
    </section>
    {data.simulated && <Showcase />}
  </div>

  const { picks, passed, left } = result
  const spent = brief.budget - left
  const flagged = passed.filter(p => p.flag && brief.topics.includes(p.topic))
  const max = Math.max(...picks.map(p => p.high), 1)
  const remove = id => { setBrief(read('remove ' + id, brief).brief); setApproved(false) }

  return <div className="board">{bar}
    <div className="work">
      <aside>
        <div className="log" aria-live="polite">{chat.map((m, i) => <p key={i} className={'bubble ' + (m.me ? 'me' : 'bot')}>{m.me || m.bot}</p>)}<span ref={end} /></div>
        {composer}
        <div className="chips">
          <button onClick={() => run('Cut the budget to ₹6,00,000')}>Cut to ₹6 lakh</button>
          <button onClick={() => run('Which is best?')}>Which is best?</button>
          <button onClick={() => run('What are the risks?')}>Risks?</button>
          {passed[0] && <button onClick={() => run(`Why not ${passed[0].id}?`)}>Why not {passed[0].id}?</button>}
        </div>
      </aside>
      <main>
        {approved && <Confetti />}
        <section className="summary">
          <div><span>Expected views</span><strong><CountUp value={result.mid} format={short} /></strong><small>Sum of lows {short(result.low)}, highs {short(result.high)}. Not a plan-wide 80% range.</small></div>
          <div><span>Spend</span><strong><CountUp value={spent} format={rs} /></strong><small>{rs(left)} unspent of {rs(brief.budget)}</small></div>
          <div><span>Creators</span><strong>{picks.length}</strong><small>{passed.length} passed over</small></div>
        </section>
        <label className="slider">Drag to change budget: <b>{rs(brief.budget)}</b>
          <input type="range" min="100000" max="2000000" step="50000" value={brief.budget}
            onChange={e => { setBrief({ ...brief, budget:+e.target.value }); setApproved(false) }} /></label>
        <div className="split" role="img" aria-label="Budget split by creator">
          {picks.map((p, i) => <i key={p.id} style={{ flexGrow:p.cost, background:COLORS[i % 8] }} title={`${p.id} ${rs(p.cost)}`}>{p.id}</i>)}
          {left > 0 && <i className="rest" style={{ flexGrow:left }} title={`Unspent ${rs(left)}`} />}
        </div>
        <Stage picks={picks} colors={COLORS} left={left} />
        <section className="agents">
          <div><h3>Trend Scout</h3><p>{brief.topics.map(t => { const v = data.trends[t] ?? 1; return `${t} is ${v > 1.05 ? 'rising' : v < .95 ? 'cooling' : 'steady'}` }).join(', ')}.</p></div>
          <div><h3>Influencer Intel</h3><p>{picks.filter(p => p.mid > p.usual).length} of {picks.length} picks are expected to beat their usual views.</p></div>
          <div className={flagged.length ? 'alert' : ''}><h3>Campaign Auditor</h3><p>{flagged.length ? `Held back ${flagged.map(p => p.id).join(', ')} for checking, even where the topic is strong. Say "add" and an ID to override.` : 'No creator in these topics was held back.'}</p></div>
        </section>
        {!picks.length && <p>No creator fits. Raise the budget or change the topic.</p>}
        {picks.map((p, i) => <article key={p.id} style={{ borderColor:COLORS[i % 8] }}>
          <header><h2>{p.id} <small>{p.topic}, {short(p.followers)} followers</small></h2><b>{rs(p.cost)} for {p.n} post{p.n > 1 && 's'}</b></header>
          <div className="range" aria-hidden="true">
            <i style={{ left:`${p.low / max * 100}%`, width:`${(p.high - p.low) / max * 100}%`, background:COLORS[i % 8] }} />
            <em style={{ left:`${p.mid / max * 100}%` }} />
          </div>
          <p>{short(p.mid)} expected views per post, likely {short(p.low)} to {short(p.high)}. Usual: {short(p.usual)}.</p>
          <p className="risk">Could be wrong if {p.posts < 15 ? `its short history (${p.posts} posts) misleads the estimate` : 'the next post falls below the low estimate'}.{p.flag && ` You overrode a check: ${p.flag}.`}</p>
          <button className="link" onClick={() => remove(p.id)}>Remove {p.id}</button>
        </article>)}
        <details><summary>What was given up ({passed.length})</summary>
          <ul>{passed.map(p => <li key={p.id}><button className="link" onClick={() => run(`add ${p.id}`)}>Add {p.id}</button> {p.why}</li>)}</ul></details>
        <button className="approve" disabled={!picks.length || approved} onClick={() => setApproved(true)}>{approved ? 'Plan approved' : `Approve ${rs(spent)} plan`}</button>
        <button className="home" onClick={() => window.history.back()}>← Back to home</button>
      </main>
    </div>
  </div>
}
