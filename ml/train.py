"""Train on real posts. Usage: python ml/train.py posts.csv
CSV columns: creator, posted_at, topic, views, followers
followers and views are as recorded at collection time: state this in the report."""
import json, sys
import numpy as np, pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor as GB

df = pd.read_csv(sys.argv[1], parse_dates=['posted_at']).sort_values('posted_at')
g = df.groupby('creator')
# only information available before each post
df['usual'] = g.views.transform(lambda s: s.shift().rolling(10, min_periods=3).median())
df['count'] = g.cumcount()
df['gap'] = g.posted_at.diff().dt.total_seconds() / 86400
df['dow'] = df.posted_at.dt.dayofweek
df['t'] = df.topic.astype('category').cat.codes
d = df.dropna(subset=['usual']).copy()
d = d[d.usual > 0]
d['y'] = np.log((d.views + 1) / (d.usual + 1))
X = ['usual', 'count', 'gap', 'dow', 't']
a, b = d.posted_at.quantile([.6, .8])
tr, cal, te = d[d.posted_at <= a], d[(d.posted_at > a) & (d.posted_at <= b)], d[d.posted_at > b].copy()
m = {q: GB(loss='quantile', quantile=q, max_depth=3, learning_rate=.05, random_state=0).fit(tr[X], tr.y) for q in (.1, .5, .9)}
# conformal correction so the 80% range is calibrated
s = np.maximum(m[.1].predict(cal[X]) - cal.y, cal.y - m[.9].predict(cal[X]))
adj = np.quantile(s, min(1, .8 * (1 + 1 / len(cal))))

def predict(f):
    base = f.usual.to_numpy() + 1
    lo, mid, hi = m[.1].predict(f[X]) - adj, m[.5].predict(f[X]), m[.9].predict(f[X]) + adj
    lo, hi = np.minimum(lo, mid), np.maximum(hi, mid)
    return [np.maximum(base * np.exp(v) - 1, 0) for v in (lo, mid, hi)]

te['low'], te['mid'], te['high'] = predict(te)
print('test posts', len(te))
print('median abs error, model    ', np.median(abs(te.views - te['mid'])))
print('median abs error, baseline ', np.median(abs(te.views - te.usual)))
print('80% range coverage         ', ((te.views >= te.low) & (te.views <= te.high)).mean())

# plan test: model picks vs most followed, one post each, same budget and simulated prices
first = te.groupby('creator').head(1).copy()
first['price'] = ((5000 + first.followers * .25) / 500).round() * 500
for name, key in (('model', first['mid'] / first.price), ('most followed', first.followers)):
    left, total = 1_000_000, 0
    for i in key.sort_values(ascending=False).index:
        if first.price[i] <= left:
            left -= first.price[i]; total += first.views[i]
    print('plan test', name, int(total))

# score each creator's next post
last = df.groupby('creator').tail(1).copy()
now = df.posted_at.max()
recent = df.groupby('creator').views.apply(lambda s: s.tail(10).median())
last['usual'] = last.creator.map(recent)
last['count'] = last['count'] + 1
last['gap'] = (now - last.posted_at).dt.total_seconds() / 86400
last['dow'] = now.dayofweek
last['low'], last['mid'], last['high'] = predict(last)
# Trend Scout: topic's median lift in the last 28 days vs the 28 before
age = (now - d.posted_at).dt.days
new = d[age < 28].groupby('topic').y.median(); old = d[(age >= 28) & (age < 56)].groupby('topic').y.median()
trends = np.exp(new - old).dropna().clip(.7, 1.4).to_dict()
# Campaign Auditor: unusually spiky view history
spread = df.groupby('creator').views.apply(lambda s: s.std() / (s.mean() + 1))
cut = spread.quantile(.9)
creators = [dict(id=f'C{n:02d}', topic=r.topic, followers=int(r.followers), usual=int(r.usual),
    low=int(r.low), mid=int(r.mid), high=int(r.high), posts=int(r['count']),
    flag='View counts swing unusually between posts' if spread[r.creator] > cut else None)
    for n, (_, r) in enumerate(last.iterrows(), 1)]
json.dump(dict(simulated=False, trends=trends, creators=creators), open('public/predictions.json', 'w'))
print('wrote public/predictions.json')
