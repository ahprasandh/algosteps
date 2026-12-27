// Caching: cache-aside in front of a database, hit/miss, TTL, LRU eviction and stale data.
const N = {
  user: { id: 'user', x: -300, y: 40, label: 'users', size: 44 },
  app: { id: 'app', x: -140, y: 40, label: 'app', size: 48, h: 26 },
  cache: { id: 'cache', x: 20, y: -70, label: 'cache', size: 50 },
  db: { id: 'db', x: 40, y: 130, label: 'DB', size: 52, h: 30 },
}
const EDGES = [['user', 'app'], ['app', 'cache'], ['app', 'db']]

// One graph layer for the system plus an array showing what is inside the cache (4 slots).
const scene = ({ hot = [], dim = [], mint = [], tags = {}, flow = [], packets = [], slots, slotLabels, slotTones = {}, pointers = [] }) => [
  {
    type: 'graph', id: 'sys',
    nodes: Object.keys(N).map((k) => ({
      ...N[k],
      tone: hot.includes(k) ? 'accent' : mint.includes(k) ? 'mint' : dim.includes(k) ? 'dim' : 'stone',
      tag: tags[k],
    })),
    edges: EDGES.map(([a, b]) => {
      const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
      return { from: a, to: b, tone: f ? 'accent' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
    }),
    packets,
  },
  {
    type: 'array', id: 'slots', at: [220, -70], title: 'in cache',
    cells: slots.map((v) => v ?? { v: '', tone: 'ghost' }),
    tones: slotTones, labels: slotLabels, pointers,
  },
]

const OLD = ['i7', 'i9', 'i3', null]
const T3 = ['', '', '', '']

export default {
  panelTitle: 'Reads',
  code: [
    'get(key):',
    '    v ← cache.get(key)',
    '    if v exists: return v              // hit',
    '    v ← db.query(key)                  // miss',
    '    cache.set(key, v, ttl = 60 s)',
    '    return v',
    'update(key, v):',
    '    db.write(key, v)',
    '    cache.delete(key)                  // next read refills',
  ],
  steps: [
    {
      title: 'The database is the bottleneck',
      tag: 'Concept',
      body: [
        'A shop serves **1,000 reads per second** of product pages. Every read goes to the database, which takes about 10 ms per query and is close to its limit.',
        'Most of those reads ask for the same few popular items. Asking the database the same question again and again is wasted work.',
      ],
      picture: 'Keeping the tools you use every day on your desk instead of walking to the shed each time.',
      lines: [1],
      scene: scene({ hot: ['db'], dim: ['cache'], tags: { db: '1000/s' }, flow: [['user', 'app'], ['app', 'db']], slots: [null, null, null, null], slotLabels: T3 }),
      panel: [
        { label: 'reads', sub: 'all go to the DB', value: '1,000/s', hot: true },
        { label: 'DB query', sub: 'per read', value: '10 ms' },
      ],
    },
    {
      title: 'Check the cache: a miss',
      tag: 'Miss',
      body: [
        'We put an in-memory **cache** (a key-value store like Redis) beside the app. With **cache-aside**, the app asks the cache first.',
        'A user opens item 42. The cache holds items 7, 9 and 3, but not `item:42`, so this read is a **miss**. That check cost 0.5 ms.',
      ],
      lines: [2],
      scene: scene({ hot: ['cache'], tags: { cache: 'miss' }, flow: [['app', 'cache']], packets: [{ id: 'q', from: 'app', to: 'cache', t: 0.5, label: 'i42?' }], slots: OLD, slotLabels: T3 }),
      panel: [
        { label: 'cache check', sub: 'item:42 not there', value: '0.5 ms', hot: true },
        { label: 'so far', sub: '', value: '0.5 ms' },
      ],
    },
    {
      title: 'Fill it from the database',
      tag: 'Miss',
      body: [
        'On a miss the app reads item 42 from the database (10 ms), then **writes it into the cache** with a time-to-live of 60 s before replying.',
        'The cache never talks to the database itself. The app does both steps, which is why this pattern is called cache-aside.',
      ],
      lines: [4, 5, 6],
      scene: scene({ hot: ['db'], flow: [['db', 'app'], ['app', 'cache']], packets: [{ id: 'q', from: 'db', to: 'app', t: 0.4, label: 'row' }], slots: ['i7', 'i9', 'i3', 'i42'], slotTones: { 3: 'accent' }, slotLabels: ['', '', '', '60 s'] }),
      panel: [
        { label: 'miss total', sub: 'check + DB query', value: '10.5 ms', hot: true },
        { label: 'TTL', sub: 'item:42 stored for', value: '60 s' },
      ],
    },
    {
      title: 'The next read is a hit',
      tag: 'Hit',
      body: [
        'A second user opens item 42 a moment later. The cache has it, so this is a **hit**: the answer comes back in 0.5 ms and the database is not touched.',
      ],
      lines: [2, 3],
      scene: scene({ mint: ['cache'], dim: ['db'], tags: { cache: 'hit' }, flow: [['cache', 'app'], ['app', 'user']], packets: [{ id: 'q', from: 'cache', to: 'app', t: 0.4, tone: 'mint', label: 'i42' }], slots: ['i7', 'i9', 'i3', 'i42'], slotTones: { 3: 'mint' }, slotLabels: ['', '', '', '58 s'] }),
      panel: [
        { label: 'hit', sub: 'served from memory', value: '0.5 ms', hot: true },
        { label: 'vs miss', sub: '', value: '10.5 ms' },
      ],
    },
    {
      title: 'Hit ratio does the maths',
      tag: 'Numbers',
      body: [
        'Say 90% of reads are hits. Average time = 0.9 × 0.5 + 0.1 × 10.5 = **1.5 ms**, down from 10 ms.',
        'The database now sees only the 10% of misses: 100 reads/s instead of 1,000. At a 99% hit ratio it would be just 10/s, so every extra point of **hit ratio** matters.',
      ],
      lines: [2, 3, 4],
      scene: scene({ mint: ['cache'], tags: { cache: '900/s', db: '100/s' }, flow: [['app', 'cache'], ['app', 'db']], slots: ['i7', 'i9', 'i3', 'i42'], slotLabels: T3 }),
      panel: [
        { label: 'hit ratio', sub: 'reads found in cache', value: '90%', hot: true },
        { label: 'avg read', sub: '0.9×0.5 + 0.1×10.5', value: '1.5 ms' },
        { label: 'DB load', sub: 'misses only', value: '100/s' },
      ],
    },
    {
      title: 'TTL: entries expire',
      tag: 'TTL',
      body: [
        '60 s after it was stored, `item:42` **expires** and the cache drops it. The next read misses and refills it with fresh data from the database.',
        'The TTL caps how old a cached answer can get. Short TTL: fresher data, more misses. Long TTL: more hits, older data.',
      ],
      lines: [5],
      scene: scene({ hot: ['cache'], tags: { cache: 'expired' }, slots: ['i7', 'i9', 'i3', { v: 'i42', tone: 'ghost' }], slotLabels: ['', '', '', '0 s'] }),
      panel: [
        { label: 'item:42 age', sub: 'reached its TTL', value: '60 s', hot: true },
        { label: 'next read', sub: 'refills from DB', value: 'miss' },
      ],
    },
    {
      title: 'Full cache: evict the oldest',
      tag: 'Eviction',
      body: [
        'Memory is limited. Our cache holds 4 items and is full when item 5 is requested. Something must go.',
        'The usual rule is **LRU** (least recently used): drop the entry nobody has read for the longest time. Here that is item 9, so item 5 takes its slot.',
      ],
      lines: [5],
      scene: scene({ hot: ['cache'], tags: { cache: 'full' }, slots: ['i7', 'i5', 'i3', 'i42'], slotTones: { 1: 'accent' }, slotLabels: ['', 'i9 out', '', ''], pointers: [{ i: 1, label: 'evict LRU', tone: 'accent' }] }),
      panel: [
        { label: 'capacity', sub: 'slots in our cache', value: '4', hot: true },
        { label: 'evicted', sub: 'least recently used', value: 'item 9' },
      ],
    },
    {
      title: 'Pitfall: stale data',
      tag: 'Invalidation',
      body: [
        'The price of item 42 changes from $20 to $25 in the database, but the cache still says $20. Readers see a **stale** price until the TTL runs out.',
        'Fix: on every write, update the database and then **delete** the cache key, so the next read refills it. Deleting is safer than overwriting, because two racing writers can leave the wrong value behind. Keep the TTL as a safety net.',
      ],
      lines: [7, 8, 9],
      scene: scene({ hot: ['db', 'cache'], tags: { db: '$25', cache: '$20' }, flow: [['app', 'db'], ['app', 'cache']], packets: [{ id: 'q', from: 'app', to: 'cache', t: 0.6, tone: 'dark', label: 'delete' }], slots: ['i7', 'i5', 'i3', 'i42'], slotTones: { 3: 'accent' }, slotLabels: ['', '', '', 'stale'] }),
      panel: [
        { label: 'DB price', sub: 'source of truth', value: '$25', hot: true },
        { label: 'cached price', sub: 'until deleted', value: '$20' },
      ],
    },
    {
      title: 'What caching buys',
      tag: 'Result',
      body: [
        'With a 90% hit ratio, average reads drop from 10 ms to **1.5 ms** and database load from 1,000 to 100 reads/s. Cache lookups are O(1).',
        'The price is memory, a little staleness (up to one TTL), and the work of invalidating keys on writes.',
      ],
      lines: [1, 2, 3, 4, 5, 6],
      scene: scene({ mint: ['cache'], tags: { cache: '1.5 ms', db: '100/s' }, slots: ['i7', 'i5', 'i3', 'i42'], slotLabels: T3 }),
      panel: [
        { label: 'avg read', sub: 'was 10 ms', value: '1.5 ms', hot: true },
        { label: 'DB load', sub: 'was 1,000/s', value: '100/s' },
        { label: 'staleness', sub: 'worst case', value: '≤ 60 s' },
      ],
    },
  ],
}
