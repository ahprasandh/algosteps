// Case study: a URL shortener. One write path (create a code), one read path (redirect),
// plus an async analytics side path.
const N = {
  user: { id: 'user', x: -340, y: 40, label: 'user', size: 42 },
  lb: { id: 'lb', x: -210, y: 40, label: 'LB', size: 44 },
  app: { id: 'app', x: -70, y: 40, label: 'app', size: 52, h: 24 },
  ids: { id: 'ids', x: -70, y: -110, label: 'ids', size: 42 },
  cache: { id: 'cache', x: 90, y: -50, label: 'cache', size: 48 },
  db: { id: 'db', x: 100, y: 110, label: 'DB', size: 54, h: 30 },
  queue: { id: 'queue', x: -50, y: 200, label: 'queue', size: 48 },
  stats: { id: 'stats', x: 100, y: 260, label: 'stats', size: 46, h: 26 },
}
const EDGES = [['user', 'lb'], ['lb', 'app'], ['app', 'ids'], ['app', 'cache'], ['app', 'db'], ['app', 'queue'], ['queue', 'stats']]
const ALL = Object.keys(N)

const scene = ({ show = ALL, hot = [], dim = [], dark = [], mint = [], tags = {}, flow = [], packets = [], extra = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({
    ...N[k], tag: tags[k],
    tone: hot.includes(k) ? 'accent' : mint.includes(k) ? 'mint' : dark.includes(k) ? 'dark' : dim.includes(k) ? 'dim' : 'stone',
  })),
  edges: EDGES.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    const faded = dim.includes(a) || dim.includes(b)
    return { from: a, to: b, tone: f ? 'accent' : faded ? 'dim' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}, ...extra]

// base62 digits of 1,000,000,000 (most significant first): 1·62⁵ + 5·62⁴ + 41·62³ + 55·62² + 42·62 + 16
const B62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
const digits = []
for (let n = 1000000000; n > 0; n = Math.floor(n / 62)) digits.unshift(n % 62)
const code = {
  type: 'array', id: 'code', at: [30, -90], cell: 44,
  cells: digits.map((d) => ({ v: B62[d], tone: 'accent' })), labels: digits,
}

export default {
  panelTitle: 'Numbers',
  code: [
    'POST /urls {long}:',
    '    id ← next id from my block   // ids service hands out 1,000 at a time',
    '    code ← base62(id)            // 1,000,000,000 → 15FTGg',
    '    DB.insert(code, long)',
    '    return sho.rt/code',
    'GET /{code}:',
    '    long ← cache.get(code) or DB.get(code), then cache it',
    '    queue.publish(click: code, time, country)   // do not wait',
    '    return 302, Location: long',
  ],
  steps: [
    {
      title: 'What are we building?',
      tag: 'Requirements',
      body: [
        'Turn a long link into `sho.rt/15FTGg`, and send anyone who opens the short link to the long one. Owners also want click counts.',
        'What matters most: redirects must be **fast** and always up, and two links must never get the same code. Creating links can be a little slower.',
      ],
      picture: 'A cloakroom ticket: a short number that leads back to your big coat.',
      lines: [1, 6],
      scene: scene({ show: ['user', 'lb', 'app', 'db'], hot: ['user'] }),
      panel: [
        { label: 'create', sub: 'long → short', value: 'write' },
        { label: 'redirect', sub: 'short → long', value: 'read', hot: true },
        { label: 'clicks', sub: 'per link', value: 'stats' },
      ],
    },
    {
      title: 'Do the numbers',
      tag: 'Estimate',
      body: [
        'Say 100 million new links a month: 100M ÷ 2.6M seconds ≈ **40 writes/s**. Links are clicked far more than created; at 100 reads per write that is **4,000 redirects/s**.',
        'Over 5 years: 100M × 60 = 6 billion links. At about 500 bytes each, 3 TB. Read-heavy, small rows, lots of them.',
      ],
      lines: [1, 6],
      scene: scene({ show: ['user', 'lb', 'app', 'db'], hot: ['app', 'db'], tags: { app: '40 w/s · 4,000 r/s', db: '3 TB' } }),
      panel: [
        { label: 'writes', sub: '100M ÷ 2.6M s', value: '~40/s', hot: true },
        { label: 'reads', sub: '100 × writes', value: '~4,000/s', hot: true },
        { label: 'links', sub: '5 years', value: '6 B' },
        { label: 'storage', sub: '6 B × 500 B', value: '3 TB' },
      ],
    },
    {
      title: 'Short codes: base62',
      tag: 'IDs',
      body: [
        'Give every link a unique number, then write it in **base62** (0–9, a–z, A–Z). 1,000,000,000 becomes `15FTGg`: digits 1, 5, 41, 55, 42, 16.',
        'Six characters give 62⁶ ≈ 56.8 billion codes, plenty for 6 billion links. To avoid a central counter on every write, an `ids` service hands each app server a block of 1,000 numbers at a time.',
      ],
      lines: [2, 3],
      scene: scene({ show: ['user', 'lb', 'app', 'ids'], hot: ['ids'], dim: ['user', 'lb'], tags: { ids: 'block of 1,000' }, flow: [['ids', 'app']], extra: [code] }),
      panel: [
        { label: 'id', sub: 'from my block', value: '1,000,000,000', hot: true },
        { label: 'code', sub: 'base62', value: '15FTGg', hot: true },
        { label: 'capacity', sub: '62⁶', value: '56.8 B' },
      ],
    },
    {
      title: 'Write path',
      tag: 'Write',
      body: [
        '`POST /urls` lands on any app server behind the LB. It takes the next id from its block, encodes it and inserts `(15FTGg, long URL)` into the database.',
        'No collision check is needed: ids are unique, so codes are unique. At 40 writes/s a single database primary is plenty.',
      ],
      lines: [1, 2, 3, 4, 5],
      scene: scene({ hot: ['app', 'db'], dim: ['cache', 'queue', 'stats'], flow: [['user', 'lb'], ['lb', 'app'], ['app', 'db']], packets: [{ id: 'p', from: 'app', to: 'db', t: 0.5, label: 'insert 15FTGg' }] }),
      panel: [
        { label: 'writes', sub: 'one insert each', value: '40/s', hot: true },
        { label: 'returns', sub: '', value: 'sho.rt/15FTGg' },
      ],
    },
    {
      title: 'Read path with a cache',
      tag: 'Read',
      body: [
        'A click on `sho.rt/15FTGg` asks the app for the long URL. Most clicks go to a small set of popular links, so a **cache** in front of the database pays off.',
        'Keeping the 10 million hottest links (10M × 500 B = 5 GB) gives about a 90% hit rate: the database sees only 400 of the 4,000 reads/s.',
      ],
      lines: [6, 7],
      scene: scene({ hot: ['cache'], dim: ['ids', 'queue', 'stats'], tags: { cache: 'hit 90%', db: '400 r/s' }, flow: [['user', 'lb'], ['lb', 'app'], ['app', 'cache']], packets: [{ id: 'p', from: 'app', to: 'cache', t: 0.55, label: 'get 15FTGg' }] }),
      panel: [
        { label: 'cache size', sub: '10M × 500 B', value: '5 GB', hot: true },
        { label: 'hit rate', sub: 'popular links', value: '90%' },
        { label: 'DB reads', sub: '10% of 4,000', value: '400/s' },
      ],
    },
    {
      title: '301 or 302?',
      tag: 'Redirect',
      body: [
        'A **301** (moved permanently) lets browsers remember the answer and skip us next time. Less traffic, but we never see those clicks and cannot change the target.',
        'A **302** (found, temporary) makes every click come back to us. We pick 302: counting clicks is a requirement, and 4,000 cached reads/s is cheap.',
      ],
      lines: [9],
      scene: scene({ hot: ['user'], dim: ['ids', 'queue', 'stats', 'db'], flow: [['app', 'lb'], ['lb', 'user']], packets: [{ id: 'p', from: 'lb', to: 'user', t: 0.45, tone: 'mint', label: '302 → long URL' }] }),
      panel: [
        { label: '301', sub: 'browser caches it', value: 'no stats' },
        { label: '302', sub: 'every click reaches us', value: 'chosen', hot: true },
      ],
    },
    {
      title: 'Count clicks later',
      tag: 'Async',
      body: [
        'Writing a stats row before answering would slow every redirect. Instead the app drops a small click event on a **queue** and replies at once.',
        'Workers read the queue and update counts in a separate stats store. 4,000 events/s × 100 B is 400 KB/s, about 35 GB a day; if the workers fall behind, redirects do not notice.',
      ],
      lines: [8],
      scene: scene({ hot: ['queue', 'stats'], dim: ['ids', 'db'], tags: { stats: '4,000 events/s' }, flow: [['app', 'queue'], ['queue', 'stats'], ['lb', 'app']], packets: [{ id: 'p', from: 'app', to: 'queue', t: 0.45, label: 'click' }] }),
      panel: [
        { label: 'events', sub: 'one per click', value: '4,000/s', hot: true },
        { label: 'volume', sub: '400 KB/s × 86,400 s', value: '~35 GB/day' },
        { label: 'redirect waits', sub: 'for stats', value: 'no' },
      ],
    },
    {
      title: 'The whole design',
      tag: 'Result',
      body: [
        'Stateless app servers behind an LB, unique ids in **base62**, one database for 40 writes/s, a 5 GB cache absorbing 90% of 4,000 reads/s, 302 redirects and click counting off the hot path.',
        'To grow: add app servers freely, add read replicas or shard the links table by code, and make the `ids` service redundant: each server still has a block of 1,000 ids if it blips.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      scene: scene({ mint: ['cache'], tags: { db: '3 TB', cache: '5 GB', ids: 'blocks' } }),
      panel: [
        { label: 'redirects', sub: '90% from cache', value: '4,000/s', hot: true },
        { label: 'creates', sub: '', value: '40/s' },
        { label: 'storage', sub: '5 years', value: '3 TB' },
      ],
    },
  ],
}
