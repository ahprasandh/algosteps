// System design: latency vs throughput on one service with 4 workers, each request ~50 ms of work.
const N = {
  users: { id: 'users', x: -350, y: 0, label: 'users', size: 46 },
  queue: { id: 'queue', x: -120, y: 0, label: 'queue', size: 50, h: 20 },
  w1: { id: 'w1', x: 60, y: -120, label: 'w1', size: 40 },
  w2: { id: 'w2', x: 60, y: -40, label: 'w2', size: 40 },
  w3: { id: 'w3', x: 60, y: 40, label: 'w3', size: 40 },
  w4: { id: 'w4', x: 60, y: 120, label: 'w4', size: 40 },
}
const WORKERS = ['w1', 'w2', 'w3', 'w4']
const EDGES = [['users', 'queue'], ...WORKERS.map((w) => ['queue', w])]

// Percentiles of response time at 72 req/s (90% busy), from a simple queue simulation.
const PCT = { p10: 36, p25: 57, p50: 91, p75: 145, p90: 216, p99: 397 }

// busy: workers with a job; waiting: requests lined up in front of the queue; bars: show the percentile chart.
const scene = ({ busy = [], waiting = 0, tags = {}, hot = [], incoming = false, bars = null }) => {
  const packets = []
  if (incoming) packets.push({ id: 'in', from: 'users', to: 'queue', t: 0.45, label: incoming === true ? undefined : incoming })
  for (let i = 0; i < waiting; i++) packets.push({ id: `q${i}`, from: 'users', to: 'queue', t: 0.76 - i * 0.11, tone: 'blush', size: 10 })
  busy.forEach((w) => packets.push({ id: `j${w}`, from: 'queue', to: w, t: 0.62 }))
  const layers = [{
    type: 'graph', id: 'sys',
    nodes: Object.keys(N).map((k) => ({
      ...N[k],
      tone: hot.includes(k) ? 'accent' : busy.includes(k) ? 'blush' : 'stone',
      tag: tags[k],
    })),
    edges: EDGES.map(([a, b]) => {
      const active = (a === 'users' && (incoming || waiting)) || busy.includes(b)
      return { from: a, to: b, tone: active ? 'accent' : undefined, flow: active ? true : undefined }
    }),
    packets,
  }]
  if (bars) {
    const keys = Object.keys(PCT)
    layers.push({
      type: 'array', id: 'pct', at: [180, -150], bars: true, barScale: 0.16, cell: 34, gap: 18, title: 'ms',
      cells: keys.map((k) => ({ v: PCT[k], tone: bars.includes(k) ? 'accent' : 'stone' })),
      labels: keys,
    })
  }
  return layers
}

export default {
  panelTitle: 'Service health',
  code: [
    'latency     ← time from request sent to reply received',
    'throughput  ← requests finished per second',
    'capacity    ← workers ÷ work time      // 4 ÷ 0.05 s = 80/s',
    'utilisation ← arrival rate ÷ capacity',
    'in flight   ← throughput × latency     // Little\'s law',
    'if arrival rate > capacity:',
    '    queue grows without limit',
    'report p50 and p99, not the average',
  ],
  steps: [
    {
      title: 'Two different numbers',
      tag: 'Concept',
      body: [
        'Our service has a queue in front and **4 workers** behind it. Each request needs about **50 ms** of work from one worker.',
        'Two questions describe it: how long does one request take (**latency**), and how many requests can it finish each second (**throughput**)? They are related, but they are not the same thing.',
      ],
      picture: 'A motorway: travel time is latency, cars per hour past a bridge is throughput.',
      lines: [1, 2],
      scene: scene({ incoming: true }),
      panel: [
        { label: 'workers', sub: 'in parallel', value: 4 },
        { label: 'work', sub: 'per request', value: '~50 ms', hot: true },
      ],
    },
    {
      title: 'Latency: one request',
      tag: 'Latency',
      body: [
        'When the system is quiet, a request walks straight through the empty queue to a free worker. It is done after its **50 ms** of work.',
        'That is the best case. Latency can only get worse from here, because anything extra is time spent waiting.',
      ],
      lines: [1],
      scene: scene({ busy: ['w1'], hot: ['w1'], tags: { w1: '50 ms' } }),
      panel: [
        { label: 'latency', sub: 'empty queue', value: '50 ms', hot: true },
        { label: 'waiting', sub: 'in queue', value: 0 },
      ],
    },
    {
      title: 'Throughput: the ceiling',
      tag: 'Throughput',
      body: [
        'One worker finishes a request every 50 ms, so it can do 1 ÷ 0.05 = **20 per second**. Four workers side by side give a **capacity** of 4 × 20 = **80 requests/s**.',
        'Adding workers raises throughput. It does **not** make any single request faster: each one still needs its 50 ms.',
      ],
      lines: [2, 3],
      scene: scene({ busy: WORKERS, hot: WORKERS, tags: { w1: '20/s each', queue: '80/s total' } }),
      panel: [
        { label: 'per worker', sub: '1 ÷ 0.05 s', value: '20/s' },
        { label: 'capacity', sub: '4 × 20', value: '80/s', hot: true },
      ],
    },
    {
      title: 'Half load: no waiting',
      tag: 'Load',
      body: [
        'Now **40 requests/s** arrive. That is 40 ÷ 80 = **50% utilisation**: on average two workers are busy and two are free.',
        'A new request almost always finds a free worker. The middle request takes about **50 ms**, and even the slowest 1% take only about **130 ms**.',
      ],
      lines: [4],
      scene: scene({ busy: ['w1', 'w3'], incoming: '40/s', tags: { queue: 'empty' } }),
      panel: [
        { label: 'load', sub: 'arrivals', value: '40/s' },
        { label: 'busy', sub: '40 ÷ 80', value: '50%', hot: true },
        { label: 'p50', sub: 'median latency', value: '~50 ms' },
        { label: 'p99', sub: 'slowest 1%', value: '~130 ms' },
      ],
    },
    {
      title: '90% busy: a queue forms',
      tag: 'Queueing',
      body: [
        'Push it to **72 requests/s** (90% busy). Requests do not arrive evenly: little bursts find all four workers taken, so they **wait in the queue**.',
        'The work is still 50 ms, but the median latency is now about **90 ms** and the p99 about **400 ms**. **Little\'s law** checks it: 72/s × 0.113 s average ≈ 8 requests inside, about 4 working and 4 waiting.',
      ],
      lines: [4, 5],
      scene: scene({ busy: WORKERS, waiting: 4, hot: ['queue'], tags: { queue: '4 waiting' } }),
      panel: [
        { label: 'load', sub: 'arrivals', value: '72/s' },
        { label: 'busy', sub: '72 ÷ 80', value: '90%', hot: true },
        { label: 'p50', sub: 'median latency', value: '~90 ms' },
        { label: 'p99', sub: 'slowest 1%', value: '~400 ms' },
        { label: 'in flight', sub: '72 × 0.113 s', value: '≈ 8' },
      ],
    },
    {
      title: 'Past capacity',
      tag: 'Overload',
      body: [
        'At **84 requests/s** more arrive than the 80/s the workers can finish. Throughput stays stuck at 80/s and the extra 4/s pile up.',
        'After one minute, 4 × 60 = **240 requests** are waiting. A newcomer waits 240 ÷ 80 = **3 s** before work even starts, and it keeps getting worse until clients time out.',
      ],
      lines: [6, 7],
      scene: scene({ busy: WORKERS, waiting: 6, hot: ['queue', 'users'], tags: { queue: '240 waiting', users: '84/s' } }),
      panel: [
        { label: 'load', sub: 'arrivals', value: '84/s' },
        { label: 'throughput', sub: 'capped', value: '80/s' },
        { label: 'backlog', sub: 'after 60 s', value: 240, hot: true },
        { label: 'extra wait', sub: '240 ÷ 80', value: '3 s' },
      ],
    },
    {
      title: 'p50 vs p99',
      tag: 'Percentiles',
      body: [
        'Back at 72 requests/s, sort every response time and read off points. **p50** is the middle: half are faster than 91 ms. **p99** is the point only 1 in 100 requests exceed: 397 ms.',
        'The average (113 ms) looks fine and hides the tail. Users who hit the queue at a bad moment feel the p99.',
      ],
      lines: [8],
      scene: scene({ busy: WORKERS, waiting: 4, tags: { queue: '4 waiting' }, bars: ['p50', 'p99'] }),
      panel: [
        { label: 'p50', sub: 'half are faster', value: '91 ms', hot: true },
        { label: 'p90', sub: '9 in 10 faster', value: '216 ms' },
        { label: 'p99', sub: '99 in 100 faster', value: '397 ms', hot: true },
        { label: 'average', sub: 'hides the tail', value: '113 ms' },
      ],
    },
    {
      title: 'Why the tail matters',
      tag: 'Fan-out',
      body: [
        'A page that calls this service **10 times** is only as fast as its slowest call. The chance that all 10 avoid the slowest 1% is 0.99¹⁰ ≈ 0.90.',
        'So about **1 page in 10** waits on a p99-slow call. Rare for one request becomes common for a whole page.',
      ],
      lines: [8],
      scene: scene({ busy: WORKERS, waiting: 4, hot: ['users'], tags: { users: '10 calls/page' }, bars: ['p99'] }),
      panel: [
        { label: 'calls', sub: 'per page', value: 10 },
        { label: 'all fast', sub: '0.99¹⁰', value: '≈ 90%' },
        { label: 'slow pages', sub: 'hit a p99 call', value: '≈ 10%', hot: true },
      ],
    },
    {
      title: 'Leave headroom',
      tag: 'Result',
      body: [
        'Latency is time per request; throughput is requests per second. Capacity sets the ceiling, and **queueing** makes latency climb steeply well before it.',
        'Plan to run around **70–75% busy** (here 60/s: p50 ≈ 59 ms, p99 ≈ 190 ms), add workers before you get close to 80/s, and watch p99, not the average.',
      ],
      lines: [3, 4, 8],
      scene: scene({ busy: ['w1', 'w2', 'w3'], waiting: 1, incoming: '60/s', tags: { queue: 'short' } }),
      panel: [
        { label: 'load', sub: 'target', value: '60/s' },
        { label: 'busy', sub: '60 ÷ 80', value: '75%', hot: true },
        { label: 'p50', sub: 'median', value: '~59 ms' },
        { label: 'p99', sub: 'slowest 1%', value: '~190 ms' },
      ],
    },
  ],
}
