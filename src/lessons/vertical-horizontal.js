// System design: scale up (one bigger server) vs scale out (more servers behind a load balancer).
const N = {
  users: { id: 'users', x: -340, y: 0, label: 'users', size: 46 },
  lb: { id: 'lb', x: -170, y: 0, label: 'LB', size: 44 },
  a1: { id: 'a1', x: 0, y: 0, label: 'app', size: 40 },
  a2: { id: 'a2', x: 0, y: -45, label: 'app2', size: 40 },
  a3: { id: 'a3', x: 0, y: 45, label: 'app3', size: 40 },
  a4: { id: 'a4', x: 0, y: 135, label: 'app4', size: 40 },
  db: { id: 'db', x: 190, y: 0, label: 'DB', size: 54, h: 30 },
}
const FLEET = ['a1', 'a2', 'a3', 'a4']
const OUT_Y = { a1: -150, a2: -50, a3: 50, a4: 150 }
const BIG = { size: 80, h: 46 }

// mode 'up': users → one app (maybe big) → DB.  mode 'out': users → LB → 4 apps → DB.
const scene = ({ mode = 'up', big = false, hot = [], down = [], tags = {}, flow = true, extra = [] }) => {
  const show = mode === 'up' ? ['users', 'a1', 'db'] : ['users', 'lb', ...FLEET, 'db']
  const edges = mode === 'up'
    ? [['users', 'a1'], ['a1', 'db']]
    : [['users', 'lb'], ...FLEET.map((a) => ['lb', a]), ...FLEET.map((a) => [a, 'db'])]
  return [{
    type: 'graph', id: 'sys',
    nodes: show.map((k) => ({
      ...N[k],
      ...(mode === 'out' && OUT_Y[k] !== undefined ? { y: OUT_Y[k] } : {}),
      ...(k === 'a1' && big ? BIG : {}),
      ...(k === 'a1' && mode === 'out' ? { label: 'app1' } : {}),
      tone: down.includes(k) ? 'dark' : hot.includes(k) ? 'accent' : 'stone',
      tag: tags[k],
    })),
    edges: edges.map(([a, b]) => {
      const dead = down.includes(a) || down.includes(b)
      return { from: a, to: b, tone: dead ? 'ghost' : flow ? 'accent' : undefined, flow: !dead && flow ? true : undefined }
    }),
  }, ...extra]
}

export default {
  panelTitle: 'Capacity',
  code: [
    'need ← 6,000 req/s at peak',
    'one server (8 cores) ≈ 2,000 req/s',
    '// scale up: replace it with a bigger machine',
    'big server (32 cores) ≈ 8,000 req/s',
    '// scale out: add more of the same machine',
    'servers ← ceil(6,000 ÷ 2,000) + 1 spare = 4',
    'capacity ← 4 × 2,000 = 8,000 req/s',
    'survive one failure: 3 × 2,000 = 6,000 ≥ need',
  ],
  steps: [
    {
      title: 'Outgrowing one server',
      tag: 'Concept',
      body: [
        'A shop runs on **one app server** with 8 cores. It handles about **2,000 requests/s**. A sale is coming and peak traffic is forecast at **6,000 requests/s**.',
        'There are two ways to get 3× more capacity: make the machine **bigger**, or add **more machines**.',
      ],
      picture: 'Moving house: rent one huge truck, or several small vans.',
      lines: [1, 2],
      scene: scene({ hot: ['a1'], tags: { a1: '2,000/s', users: 'need 6,000/s' } }),
      panel: [
        { label: 'need', sub: 'peak forecast', value: '6,000/s', hot: true },
        { label: 'have', sub: '1 × 8 cores', value: '2,000/s' },
      ],
    },
    {
      title: 'Scale up: a bigger box',
      tag: 'Vertical',
      body: [
        '**Vertical scaling** swaps the server for a bigger one: 32 cores and 4× the memory. If the code can use all the cores, that is roughly 4 × 2,000 = **8,000 requests/s**.',
        'Nothing else changes: same single address, same code, no load balancer. That simplicity is the main appeal.',
      ],
      lines: [3, 4],
      scene: scene({ big: true, hot: ['a1'], tags: { a1: '32 cores · 8,000/s' } }),
      panel: [
        { label: 'need', sub: 'peak forecast', value: '6,000/s' },
        { label: 'have', sub: '1 × 32 cores', value: '8,000/s', hot: true },
        { label: 'cost', sub: 'example price', value: '$1,400/mo' },
      ],
    },
    {
      title: 'Where scaling up stops',
      tag: 'Limits',
      body: [
        'Big machines cost more per core: here 4× the power for $1,400 instead of 4 × $300 = $1,200. And there is a **ceiling**: past the largest machine you can buy, there is no next size.',
        'Resizing usually means a restart, so each upgrade is a short outage.',
      ],
      lines: [4],
      scene: scene({ big: true, hot: ['a1'], flow: false, extra: [{ type: 'block', id: 'ceil', at: [0, 0], w: 120, h: 70, tone: 'ghost' }, { type: 'tag', id: 'ceilt', at: [0, 0], z: 70, text: 'biggest you can buy', tone: 'quiet', dy: -48 }] }),
      panel: [
        { label: '4 small', sub: '4 × $300', value: '$1,200/mo' },
        { label: '1 big', sub: 'same power', value: '$1,400/mo', hot: true },
        { label: 'upgrade', sub: 'needs restart', value: 'downtime' },
      ],
    },
    {
      title: 'One box, one failure',
      tag: 'Risk',
      body: [
        'Worse, it is still **one machine**. A bad disk, a kernel panic or a deploy gone wrong takes the whole shop offline.',
        'Capacity drops from 8,000 to **0 requests/s** in an instant. This is a **single point of failure**.',
      ],
      lines: [4],
      scene: scene({ big: true, down: ['a1'], hot: ['users'], tags: { a1: 'down', users: 'errors' } }),
      panel: [
        { label: 'have', sub: 'server down', value: '0/s', hot: true },
        { label: 'need', sub: 'peak forecast', value: '6,000/s' },
      ],
    },
    {
      title: 'Scale out: more boxes',
      tag: 'Horizontal',
      body: [
        '**Horizontal scaling** keeps the small 8-core server and runs several copies. 6,000 ÷ 2,000 = 3 are enough; we run **4** to keep one spare.',
        'A **load balancer** spreads requests over them: 4 × 2,000 = **8,000 requests/s**, for 4 × $300 = $1,200 a month.',
      ],
      lines: [5, 6, 7],
      scene: scene({ mode: 'out', hot: ['lb'], tags: { lb: '4 × 2,000/s' } }),
      panel: [
        { label: 'servers', sub: '3 needed + 1 spare', value: 4 },
        { label: 'have', sub: '4 × 2,000', value: '8,000/s', hot: true },
        { label: 'cost', sub: '4 × $300', value: '$1,200/mo' },
      ],
    },
    {
      title: 'Lose one, keep going',
      tag: 'Failure',
      body: [
        'One server dies. The load balancer notices and stops sending it traffic.',
        'The other three still give 3 × 2,000 = **6,000 requests/s**, exactly the peak. Losing one box now costs a quarter of capacity, not all of it.',
      ],
      lines: [8],
      scene: scene({ mode: 'out', down: ['a3'], tags: { a3: 'down', lb: '3 × 2,000/s' } }),
      panel: [
        { label: 'alive', sub: 'of 4', value: 3 },
        { label: 'have', sub: '3 × 2,000', value: '6,000/s', hot: true },
        { label: 'need', sub: 'peak forecast', value: '6,000/s' },
      ],
    },
    {
      title: 'The price of more boxes',
      tag: 'Trade-off',
      body: [
        'Scaling out is not free. Any server may get any request, so the app must keep no user data in memory: it must be **stateless**. There is a load balancer to run, and 4 machines to deploy and watch.',
        'And all 4 now hit the **same database**. Once the app tier scales, the database is usually the next bottleneck.',
      ],
      lines: [6, 7],
      scene: scene({ mode: 'out', hot: ['db'], tags: { db: '4× the load', lb: 'extra hop' } }),
      panel: [
        { label: 'app tier', sub: 'must be stateless', value: '4 boxes' },
        { label: 'DB', sub: 'still one machine', value: 'bottleneck', hot: true },
      ],
    },
    {
      title: 'Use both, in order',
      tag: 'Result',
      body: [
        'Scale **up** first while it is cheap and simple. Scale **out** the stateless tiers when you need more than one machine can give, or when one failure must not take you down.',
        'Databases often stay scaled-up longest, then grow with replicas and shards, covered in later lessons.',
      ],
      lines: [3, 5],
      scene: scene({ mode: 'out', hot: FLEET, tags: { lb: '8,000/s', db: 'scale up' } }),
      panel: [
        { label: 'up', sub: 'simple, has a ceiling', value: '1 box' },
        { label: 'out', sub: 'survives failures', value: 'N boxes', hot: true },
      ],
    },
  ],
}
