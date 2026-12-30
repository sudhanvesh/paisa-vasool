// Illustrative sales figures. Public post data has no revenue, so these are made up and never feed the planner.
const ROWS = [
  ['C01','Skincare','Sunscreen','Brand A',420000,310],
  ['C07','Skincare','Face serum','Brand B',365000,240],
  ['C02','Fitness','Protein bar','Brand C',298000,1490],
  ['C08','Fitness','Gym bag','Brand D',187000,125],
  ['C03','Food','Cold coffee','Brand E',256000,1710],
  ['C05','Tech','Earbuds','Brand F',512000,256],
  ['C04','Fashion','Sneakers','Brand G',334000,134],
  ['C06','Study','Planner kit','Brand A',96000,192],
]
// Published figures, each with its source.
const FACTS = [
  ['2 to 2.5 million','monetised creators in India (BCG, 2025)','https://retales.in/knowledge/articles/influencer-marketing-creator-economy-statistics-india-2026'],
  ['$350 to 400 billion','yearly consumer spending that creators influence, not what they earn (BCG, 2025)','https://retales.in/knowledge/articles/influencer-marketing-creator-economy-statistics-india-2026'],
  ['₹3,375 crore','influencer marketing market forecast for 2026 (EY, made in 2024)','https://qolab.in/blog/influencer-marketing-statistics-india-2026'],
  ['About 1 in 4','profiles pitched to brands failed an audience authenticity screen (Reelax, 2026)','https://www.business-standard.com/content/press-releases-ani/indian-creator-economy-report-2026-126121800490_1.html'],
]
const rs = n => '₹' + n.toLocaleString('en-IN')

export default function Showcase() {
  const rows = [...ROWS].sort((a, b) => b[4] - a[4])
  const brands = Object.entries(rows.reduce((m, r) => ({ ...m, [r[3]]:(m[r[3]] || 0) + r[4] }), {})).sort((a, b) => b[1] - a[1])
  return <section className="showcase">
    <h2>India’s creator market</h2>
    <div className="cards">{FACTS.map(([big, label, url]) => <article key={big}>
      <strong>{big}</strong><p>{label}</p><a href={url} target="_blank" rel="noreferrer">Read the source</a>
    </article>)}</div>
    <h2>Creators who sell</h2>
    <p>Sample figures, all simulated. Names are hidden and brands are fictional.</p>
    <div className="cards">{rows.map(([id, topic, product, brand, rev, orders]) => <article key={id}>
      <h3>{id} <small>{topic}</small></h3>
      <p>Sells {product} for {brand}</p>
      <strong>{rs(rev)}</strong>
      <p>revenue from {orders.toLocaleString('en-IN')} orders</p>
    </article>)}</div>
    <h2>Revenue each company got</h2>
    <ul>{brands.map(([name, total]) => <li key={name}>
      <span>{name}</span><i style={{ width:`${total / brands[0][1] * 100}%` }} /><b>{rs(total)}</b>
    </li>)}</ul>
  </section>
}
