// Unique IDs at scale: order ids for a shop, from one counter to a Snowflake-style 64-bit layout.
// Scene: three app servers (w1–w3) on the left; on the right a database, an index, or the bit layout.

const N = {
  w1: { id: 'w1', x: -330, y: -120, label: 'w1', size: 42, h: 22 },
  w2: { id: 'w2', x: -330, y: 0, label: 'w2', size: 42, h: 22 },
  w3: { id: 'w3', x: -330, y: 120, label: 'w3', size: 42, h: 22 },
  db: { id: 'db', x: -130, y: 0, label: 'DB', size: 56, h: 32 },
  s1: { id: 's1', x: -130, y: -80, label: 's1', size: 50, h: 30 },
  s2: { id: 's2', x: -130, y: 80, label: 's2', size: 50, h: 30 },
}
const W = ['w1', 'w2', 'w3']

// Graph of servers. `links` are [from, to] pairs; `hot` nodes are coral.
const servers = ({ show = [...W, 'db'], links = W.map((w) => [w, 'db']), hot = [], mint = [], tags = {}, flow = [], packets = [] }) => ({
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({ ...N[k], tone: hot.includes(k) ? 'accent' : mint.includes(k) ? 'mint' : 'stone', tag: tags[k], tagTone: hot.includes(k) ? 'accent' : 'dark' })),
  edges: links.map(([a, b]) => ({ from: a, to: b, tone: flow.includes(a) ? 'accent' : undefined, flow: flow.includes(a) ? true : undefined })),
  packets,
})

// The 64-bit layout as one row of four fields; the label under each cell gives its bit count.
const FIELDS = [
  { id: 'sign', bits: '1 bit', v: '0' },
  { id: 'time', bits: '41 bits', v: 'time' },
  { id: 'mid', bits: '10 bits', v: 'mid' },
  { id: 'seq', bits: '12 bits', v: 'seq' },
]
const bitLayout = ({ hot = [], dim = [], values = {}, pointers = [] } = {}) => [{ type: 'text', id: 'bits:title', at: [120, -100], text: '64-bit id' }, {
  type: 'array', id: 'bits', at: [40, -40], cell: 54, gap: 8,
  cells: FIELDS.map((f) => ({ v: values[f.id] ?? f.v, tone: hot.includes(f.id) ? 'accent' : dim.includes(f.id) ? 'dim' : 'stone' })),
  labels: FIELDS.map((f) => f.bits),
  pointers,
}]

export default {
  panelTitle: 'Order ids',
  code: [
    '// 1. auto-increment',
    'id ← db.counter; db.counter ← id + 1',
    '// 2. UUID v4',
    'id ← 122 random bits (+ 6 fixed version bits)',
    '// 3. Snowflake-style, 64 bits',
    'nextId():',
    '    now ← ms since our epoch',
    '    if now = lastMs: seq ← seq + 1   // 4,096 used? wait 1 ms',
    '    else: seq ← 0',
    '    lastMs ← now',
    '    return (now << 22) | (machine << 12) | seq',
  ],
  steps: [
    {
      title: 'Every order needs an id',
      tag: 'Concept',
      body: [
        'Our shop has three app servers, `w1`–`w3`, creating orders. Each order needs an id that is **unique** and fits nicely in an index.',
        'The easy answer: let the database count. Orders get 1041, 1042, 1043, and the counter moves on to 1044.',
      ],
      picture: 'A deli ticket machine: everyone pulls the next number from the same roll.',
      lines: [1, 2],
      scene: [servers({ hot: ['db'], tags: { db: 'next: 1044', w1: '1041', w2: '1042', w3: '1043' }, flow: W })],
      panel: [
        { label: 'last id', sub: 'from the counter', value: 1043 },
        { label: 'next id', sub: '', value: 1044, hot: true },
      ],
    },
    {
      title: 'Where counters break',
      tag: 'Limits',
      body: [
        'The orders table is now split over two shards. Each shard has its own counter, so `s1` and `s2` both hand out **id 7**: two different orders, one id.',
        'Even unsharded, one counter means every insert must reach that one database first, and ids leak volume: a customer with order 1042 can guess how many orders you have.',
      ],
      lines: [2],
      scene: [servers({
        show: [...W, 's1', 's2'], links: [['w1', 's1'], ['w2', 's1'], ['w2', 's2'], ['w3', 's2']], hot: ['s1', 's2'],
        tags: { s1: 'id 7', s2: 'id 7' }, flow: ['w1', 'w3'],
      })],
      panel: [
        { label: 's1 counter', sub: 'its own', value: 7, hot: true },
        { label: 's2 counter', sub: 'its own', value: 7, hot: true },
        { label: 'clash', sub: 'two orders, one id', value: 'yes' },
      ],
    },
    {
      title: 'UUIDs: no coordination',
      tag: 'UUID',
      body: [
        'A **UUID** (version 4) is 128 bits, 122 of them random. Each server makes its own ids with no counter and no network call.',
        'Clashes are not worth worrying about: after a billion ids, the chance of any two matching is about 1 in 10^19.',
      ],
      lines: [3, 4],
      scene: [servers({ mint: W, tags: { w1: '9f3c…', w2: '04ab…', w3: 'e71d…' }, flow: W })],
      panel: [
        { label: 'size', sub: '128 bits', value: '16 bytes' },
        { label: 'random bits', sub: '', value: 122, hot: true },
        { label: 'coordination', sub: 'per id', value: 'none' },
      ],
    },
    {
      title: 'The cost of random',
      tag: 'Trade-off',
      body: [
        'Database indexes keep ids **sorted**. Increasing ids always land on the last page, which stays in memory. Random UUIDs land on any page, so inserts touch pages all over the index: more disk reads and page splits.',
        'They are also twice the size of a 64-bit number and say nothing about when the order was made.',
      ],
      lines: [4],
      scene: [
        servers({}),
        { type: 'text', id: 'idx:title', at: [150, -40], text: 'index pages (sorted)' },
        { type: 'array', id: 'idx', at: [70, 30], cells: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'], index: false, hot: [1, 4, 6], pointers: [{ i: 4, label: 'UUID insert', tone: 'accent' }, { i: 7, label: 'next counter id' }] },
      ],
      panel: [
        { label: 'UUID inserts', sub: 'random pages', value: 'p2, p5, p7', hot: true },
        { label: 'counter inserts', sub: 'always', value: 'p8' },
        { label: 'size', sub: 'vs 64-bit', value: '16 vs 8 B' },
      ],
    },
    {
      title: 'Build the id from parts',
      tag: 'Snowflake',
      body: [
        'A **Snowflake-style** id packs three parts into one 64-bit number: a timestamp, a machine number and a sequence counter. The top bit stays 0 so the number is positive.',
        'Each server only needs its own machine number. Everything else it knows locally.',
      ],
      lines: [5, 6, 11],
      scene: [servers({ tags: { w1: 'm1', w2: 'm2', w3: 'm3' }, show: W, links: [] }), ...bitLayout()],
      panel: [
        { label: 'layout', sub: '1 + 41 + 10 + 12', value: '64 bits', hot: true },
        { label: 'size', sub: 'fits a bigint', value: '8 bytes' },
      ],
    },
    {
      title: 'Time first',
      tag: 'Timestamp',
      body: [
        'The highest 41 bits hold **milliseconds since our own epoch** (say 1 Jan 2025). Since time is in the top bits, newer ids are bigger numbers, so inserts land at the end of the index again.',
        '2^41 ms is about **69.7 years** before the field runs out.',
      ],
      lines: [7, 11],
      scene: [servers({ show: W, links: [] }), ...bitLayout({ hot: ['time'], dim: ['sign', 'mid', 'seq'] })],
      panel: [
        { label: 'time bits', sub: '', value: 41 },
        { label: '2^41 ms', sub: '2,199,023,255,552 ms', value: '69.7 yrs', hot: true },
      ],
    },
    {
      title: 'Machine and sequence',
      tag: 'Uniqueness',
      body: [
        '10 machine bits allow **1,024** generators, each given its number once at startup. 12 sequence bits count ids made within the same millisecond on that machine: **4,096** per ms.',
        'That is 4,096 × 1,000 = **4,096,000 ids/s per machine**. If a busy machine uses all 4,096 in one ms, it waits for the next ms.',
      ],
      lines: [8, 9],
      scene: [servers({ show: W, links: [], hot: ['w2'], tags: { w2: 'm2' } }), ...bitLayout({ hot: ['mid', 'seq'], dim: ['sign', 'time'] })],
      panel: [
        { label: 'machines', sub: '2^10', value: '1,024' },
        { label: 'per ms', sub: '2^12', value: '4,096' },
        { label: 'per machine', sub: '4,096 × 1,000', value: '4.1M/s', hot: true },
      ],
    },
    {
      title: 'One id, worked out',
      tag: 'Example',
      body: [
        '`w2` (machine 2) creates an order 1,000 ms after the epoch, the 4th id in that millisecond (seq 3).',
        'id = 1,000 × 2^22 + 2 × 2^12 + 3 = 4,194,304,000 + 8,192 + 3 = **4,194,312,195**. Read it back by shifting: the time, machine and sequence all come out again.',
      ],
      lines: [6, 7, 8, 10, 11],
      scene: [
        servers({ show: W, links: [], hot: ['w2'], tags: { w2: 'm2' } }),
        ...bitLayout({ hot: ['time', 'mid', 'seq'], values: { time: '1000', mid: '2', seq: '3' }, pointers: [{ i: 1, label: '× 2^22', tone: 'accent' }, { i: 2, label: '× 2^12', tone: 'accent' }, { i: 3, label: '+ 3', tone: 'accent' }] }),
      ],
      panel: [
        { label: 'time', sub: '1,000 × 4,194,304', value: '4,194,304,000' },
        { label: 'machine', sub: '2 × 4,096', value: '8,192' },
        { label: 'id', sub: '+ seq 3', value: '4,194,312,195', hot: true },
      ],
    },
    {
      title: 'Trade-offs',
      tag: 'Result',
      body: [
        'Snowflake-style ids are **8 bytes**, made locally in microseconds, unique without a central counter, and roughly sorted by time, which keeps indexes happy.',
        'Watch out: machine numbers must never be reused at the same time, and if a server clock jumps backwards the generator must wait or refuse, or it may repeat ids. Ids from different machines are only ordered to within clock skew.',
      ],
      lines: [6, 7, 8, 9, 10, 11],
      scene: [servers({ show: W, links: [], mint: W, tags: { w1: 'm1', w2: 'm2', w3: 'm3' } }), ...bitLayout({ values: { time: '1000', mid: '2', seq: '3' } })],
      panel: [
        { label: 'auto-increment', sub: 'one counter', value: '8 B' },
        { label: 'UUID v4', sub: 'random', value: '16 B' },
        { label: 'Snowflake', sub: 'time-ordered', value: '8 B', hot: true },
      ],
    },
  ],
}
