// Rate limiting: one client (u42) behind a load balancer, two API servers sharing one token bucket in redis.
const N = {
  u42: { id: 'u42', x: -290, y: 30, label: 'u42', size: 40 },
  lb: { id: 'lb', x: -150, y: 30, label: 'LB', size: 44 },
  api1: { id: 'api1', x: -10, y: -60, label: 'api1', size: 46, h: 22 },
  api2: { id: 'api2', x: -10, y: 120, label: 'api2', size: 46, h: 22 },
  redis: { id: 'redis', x: 110, y: 30, label: 'redis', size: 46, h: 22 },
  db: { id: 'db', x: 280, y: 30, label: 'DB', size: 52, h: 30 },
}
const BASE = [['u42', 'lb'], ['lb', 'api1'], ['lb', 'api2'], ['api1', 'db'], ['api2', 'db']]
const CAP = 10, RATE = 5

// One graph layer. edges: [a, b, mode] with mode 'flow' | 'back' | a tone. tags: text or [text, tone].
const BEND = { 'api1-db': -40, 'api2-db': 40 }
const scene = ({ tone = {}, tags = {}, edges = BASE, packets = [], extra = [], show = Object.keys(N).filter((k) => k !== 'redis') }) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => {
    const t = Array.isArray(tags[k]) ? tags[k] : [tags[k]]
    return { ...N[k], tone: tone[k] || 'stone', tag: t[0], tagTone: t[1] }
  }),
  edges: edges.map(([a, b, m]) => ({
    from: a, to: b, bend: BEND[a + '-' + b], tone: m === 'flow' || m === 'back' ? 'accent' : m,
    flow: m === 'flow' ? true : m === 'back' ? 'back' : undefined,
  })),
  packets,
}, ...extra]

// The bucket for key rl:u42, drawn as CAP token slots: full ones are mint, spent ones are empty.
const bucket = (full, tone = 'mint') => ({
  type: 'array', id: 'bucket', at: [-250, 230], title: 'bucket rl:u42', index: false, cell: 28, gap: 5,
  cells: Array.from({ length: CAP }, (_, i) => (i < full ? { v: '●', tone } : { v: '', tone: 'ghost' })),
})

export default {
  panelTitle: 'Bucket rl:u42',
  code: [
    'allow(user):',
    '    b ← store.get("rl:" + user)        // {tokens, last}',
    '    now ← clock()',
    '    b.tokens ← min(10, b.tokens + 5 × (now − b.last))',
    '    b.last ← now',
    '    if b.tokens < 1:',
    '        return 429, Retry-After: 1',
    '    b.tokens ← b.tokens − 1',
    '    store.put("rl:" + user, b)          // one atomic script',
    '    forward request to the backend',
  ],
  steps: [
    {
      title: 'One client, too many calls',
      tag: 'Concept',
      body: [
        'Your public API serves thousands of users. One of them, `u42`, runs a buggy script that loops and sends **200 requests a second**.',
        'Without a limit, that one client eats database capacity everyone else needs. A **rate limiter** caps how fast each client may call.',
      ],
      picture: 'A ticket machine at a deli counter: you can only be served when you hold a ticket.',
      lines: [1],
      scene: scene({
        tone: { u42: 'accent', db: 'blush' }, tags: { u42: '200/s', db: ['strained', 'accent'] },
        edges: [['u42', 'lb', 'flow'], ['lb', 'api1', 'flow'], ['lb', 'api2', 'flow'], ['api1', 'db', 'flow'], ['api2', 'db', 'flow']],
      }),
      panel: [
        { label: 'u42 sends', sub: 'runaway script', value: '200 req/s', hot: true },
        { label: 'fair share', sub: 'our limit per user', value: '5 req/s' },
      ],
    },
    {
      title: 'A bucket of tokens',
      tag: 'Token bucket',
      body: [
        'Each user gets a **token bucket** holding at most 10 tokens. Every request spends one token. Tokens drip back in at 5 per second.',
        'So `u42` can burst 10 requests at once, but over time averages at most 5 per second.',
      ],
      lines: [2, 4],
      scene: scene({ tone: { u42: 'accent' }, extra: [bucket(CAP)] }),
      panel: [
        { label: 'tokens', sub: 'bucket starts full', value: '10 / 10', hot: true },
        { label: 'capacity', sub: 'largest burst', value: CAP },
        { label: 'refill', sub: 'steady rate', value: `${RATE} / s` },
      ],
    },
    {
      title: 'A burst is fine',
      tag: 'Step',
      body: [
        '`u42` fires 8 requests in the same instant. The bucket has 10 tokens, so all 8 pass and 2 tokens remain.',
        'Bursts are normal: a page load often makes several calls at once. The bucket allows them as long as the average stays low.',
      ],
      lines: [6, 8, 10],
      scene: scene({
        tone: { u42: 'accent', api1: 'blush' },
        edges: [['u42', 'lb', 'flow'], ['lb', 'api1', 'flow'], ['lb', 'api2'], ['api1', 'db', 'flow'], ['api2', 'db']],
        packets: [{ id: 'r', from: 'lb', to: 'api1', t: 0.5, label: '×8', tone: 'mint' }],
        extra: [bucket(2)],
      }),
      panel: [
        { label: 'tokens', sub: '10 − 8', value: '2 / 10', hot: true },
        { label: 'allowed', sub: 'this burst', value: 8 },
      ],
    },
    {
      title: 'Empty bucket: 429',
      tag: 'Reject',
      body: [
        '3 more requests arrive right away. The first 2 take the last tokens. The third finds the bucket empty.',
        'It is rejected at once with **429 Too Many Requests** and a `Retry-After: 1` header, before it touches the database. Rejecting costs well under a millisecond.',
      ],
      lines: [6, 7],
      scene: scene({
        tone: { u42: 'accent', api1: 'accent' }, tags: { api1: ['429', 'accent'] },
        edges: [['u42', 'lb', 'back'], ['lb', 'api1', 'back'], ['lb', 'api2'], ['api1', 'db', 'dim'], ['api2', 'db']],
        packets: [{ id: 'r', from: 'lb', to: 'u42', t: 0.5, label: '429', tone: 'dark' }],
        extra: [bucket(0)],
      }),
      panel: [
        { label: 'tokens', sub: '2 − 2', value: '0 / 10', hot: true },
        { label: 'allowed', sub: 'of the 3', value: 2 },
        { label: 'rejected', sub: 'status 429', value: 1 },
      ],
    },
    {
      title: 'Tokens drip back',
      tag: 'Refill',
      body: [
        'Nothing runs a timer. On the next request the limiter just does the math: 1 second passed, so 5 × 1 = 5 tokens come back.',
        'The bucket never goes past 10, so a client that sleeps for an hour still only gets a burst of 10.',
      ],
      lines: [3, 4, 5],
      scene: scene({ tone: { u42: 'blush' }, tags: { u42: '+1 s' }, extra: [bucket(5)] }),
      panel: [
        { label: 'elapsed', sub: 'since last request', value: '1 s' },
        { label: 'tokens', sub: 'min(10, 0 + 5 × 1)', value: '5 / 10', hot: true },
      ],
    },
    {
      title: 'Counting by windows',
      tag: 'Compare',
      body: [
        'A simpler limiter keeps one counter per user per second: a **fixed window** of 10 per second. But edges cheat it: 10 calls at 0.75 s and 10 more at 1.0 s both pass, so 20 land within 0.5 s.',
        'A **sliding window** counts the last full second at every moment, which blocks that second batch. The token bucket avoids the edge problem too, and needs only two numbers per user.',
      ],
      lines: [4],
      scene: scene({
        tone: { u42: 'accent' },
        extra: [{
          type: 'array', id: 'win', at: [-250, 230], bars: true, barScale: 4, cell: 30, gap: 6, title: 'requests per 0.25 s',
          cells: [0, 0, 0, { v: 10, tone: 'accent' }, { v: 10, tone: 'accent' }, 0, 0, 0],
          labels: ['0', '.25', '.5', '.75', '1.0', '1.25', '1.5', '1.75'],
          range: { from: 3, to: 4, label: '20 in 0.5 s', tone: 'accent' },
        }],
      }),
      panel: [
        { label: 'window 0–1 s', sub: 'fixed: allowed', value: '10' },
        { label: 'window 1–2 s', sub: 'fixed: allowed', value: '10' },
        { label: 'any 1 s slice', sub: 'worst case', value: '20', hot: true },
      ],
    },
    {
      title: 'One bucket, many servers',
      tag: 'Shared store',
      body: [
        'The load balancer spreads `u42` across api1 and api2. If each server kept its own bucket, `u42` would get 2 × 5 = 10 per second.',
        'So the bucket lives in a **shared store** (redis) under the key `rl:u42`. Read, refill and spend run as one atomic script, so two servers can never both take the last token. It adds about 0.5 ms per request.',
      ],
      lines: [2, 9],
      scene: scene({
        show: Object.keys(N), tone: { redis: 'accent' }, tags: { redis: 'rl:u42' },
        edges: [...BASE, ['api1', 'redis', 'flow'], ['api2', 'redis', 'flow']],
        packets: [
          { id: 'k1', from: 'api1', to: 'redis', t: 0.5, label: '−1' },
          { id: 'k2', from: 'api2', to: 'redis', t: 0.5, label: '−1' },
        ],
        extra: [bucket(3)],
      }),
      panel: [
        { label: 'servers', sub: 'share one key', value: 2 },
        { label: 'tokens', sub: '5 − 2', value: '3 / 10', hot: true },
        { label: 'store call', sub: 'per request', value: '~0.5 ms' },
      ],
    },
    {
      title: 'What it costs',
      tag: 'Result',
      body: [
        '`u42` now gets bursts of 10 and 5 per second on average. Everyone else keeps their share of the database.',
        'Each check is O(1): one small record per active user. 100,000 active users × ~50 bytes is about 5 MB in redis. Decide up front whether to **fail open** (allow all) if redis is down.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      scene: scene({
        show: Object.keys(N), tone: { u42: 'mint', db: 'mint' }, tags: { u42: '5/s', redis: '5 MB' },
        edges: [['u42', 'lb', 'flow'], ['lb', 'api1', 'flow'], ['lb', 'api2'], ['api1', 'db', 'flow'], ['api2', 'db'], ['api1', 'redis'], ['api2', 'redis']],
        extra: [bucket(5)],
      }),
      panel: [
        { label: 'u42 gets', sub: 'burst / average', value: '10 / 5 per s', hot: true },
        { label: 'per check', sub: 'time', value: 'O(1)' },
        { label: 'memory', sub: '100k users × 50 B', value: '~5 MB' },
      ],
    },
  ],
}
