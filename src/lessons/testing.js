// System design: testing a checkout service. Left: the test pyramid (three stacked slabs).
// Right: the services a test touches; dim = faked, accent = really running.
const N = {
  load: { id: 'load', x: -150, y: -80, label: 'load', size: 42 },
  ui: { id: 'ui', x: -150, y: 50, label: 'web', size: 42 },
  chk: { id: 'chk', x: 0, y: 50, label: 'checkout', size: 56, h: 24 },
  pay: { id: 'pay', x: 140, y: -40, label: 'pay', size: 46 },
  db: { id: 'db', x: 150, y: 130, label: 'DB', size: 50, h: 30 },
}
const EDGES = [['load', 'chk'], ['ui', 'chk'], ['chk', 'pay'], ['chk', 'db']]
const BASE = ['ui', 'chk', 'pay', 'db']

// Pyramid levels: unit at the bottom (widest), end-to-end on top (narrowest).
const LEVELS = [
  { k: 'unit', w: 130, text: 'unit · 800' },
  { k: 'int', w: 92, text: 'integration · 120' },
  { k: 'e2e', w: 54, text: 'end-to-end · 15' },
]
const PYR = [-380, 50], LH = 16
const pyramid = (on = [], extra = {}) => LEVELS.flatMap((l, i) => {
  const tone = on.includes(l.k) ? 'accent' : on.length ? 'dim' : 'stone'
  return [
    { type: 'block', id: `lv-${l.k}`, at: PYR, w: l.w, d: l.w, h: LH, z: i * LH, tone },
    { type: 'tag', id: `lt-${l.k}`, at: PYR, z: i * LH + LH / 2, dx: -(86 - i * 8), dy: 14 - i * 26, text: extra[l.k] ?? l.text, tone: on.includes(l.k) ? 'accent' : 'quiet' },
  ]
})

const scene = ({ show = BASE, on = [], hot = [], dim = [], dark = [], tags = {}, flow = [], packets = [], lvl = {} }) => [
  ...pyramid(on, lvl),
  {
    type: 'graph', id: 'sys',
    nodes: show.map((k) => ({
      ...N[k], tag: tags[k],
      tone: hot.includes(k) ? 'accent' : dark.includes(k) ? 'dark' : dim.includes(k) ? 'dim' : 'stone',
    })),
    edges: EDGES.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
      const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
      const faded = dim.includes(a) || dim.includes(b)
      return { from: a, to: b, tone: f ? 'accent' : faded ? 'ghost' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
    }),
    packets,
  },
]

export default {
  panelTitle: 'Test budget',
  code: [
    'tests for the checkout service:',
    '    unit         800 tests, fakes for DB + pay    // ~4 s',
    '    integration  120 tests, real DB in a container // ~90 s',
    '    end-to-end    15 tests, browser → full stack   // ~10 min',
    '    contract     checkout ⇄ pay: agreed request + response',
    '    load         ramp req/s until p99 or errors break',
    'every push:      unit + integration + contract',
    'before release:  end-to-end + load',
  ],
  steps: [
    {
      title: 'Many tests, many sizes',
      tag: 'Concept',
      body: [
        'Our shop has a **checkout** service. It is called by the web front end, charges cards through a `pay` service and writes orders to a database.',
        'A test can check one function, two parts together, or the whole flow like a real customer. Small tests are fast and cheap; big ones are slow but closer to reality. The **test pyramid** says: many small, few big.',
      ],
      picture: 'Checking a car: test each bolt on the bench, then the engine on a stand, then one drive around the block.',
      lines: [1],
      scene: scene({}),
      panel: [
        { label: 'unit', sub: 'one function', value: 800 },
        { label: 'integration', sub: 'parts together', value: 120 },
        { label: 'end-to-end', sub: 'whole flow', value: 15 },
      ],
    },
    {
      title: 'Unit tests: one piece',
      tag: 'Unit',
      body: [
        'A **unit test** runs one function in memory, for example `applyDiscount(cart, "SAVE10")`. The database and `pay` are replaced by fakes that answer instantly.',
        'At about 5 ms each, all 800 run in about 4 seconds, so developers run them on every save. They catch logic bugs, not wiring bugs.',
      ],
      lines: [2],
      scene: scene({ on: ['unit'], hot: ['chk'], dim: ['ui', 'pay', 'db'], tags: { pay: 'fake', db: 'fake' } }),
      panel: [
        { label: 'unit', sub: '800 × 5 ms', value: '4 s', hot: true },
        { label: 'catches', sub: 'wrong maths, edge cases', value: 'logic' },
      ],
    },
    {
      title: 'Integration: real parts',
      tag: 'Integration',
      body: [
        'An **integration test** joins checkout to a real database started in a throwaway container. It checks the SQL, the schema and the transactions really work.',
        'Each test needs setup and real I/O: about 0.75 s, so 120 tests take about 90 s. `pay` is still faked; it belongs to another team.',
      ],
      lines: [3],
      scene: scene({ on: ['int'], hot: ['chk', 'db'], dim: ['ui', 'pay'], tags: { pay: 'fake', db: 'real' }, flow: [['chk', 'db']], packets: [{ id: 'q', from: 'chk', to: 'db', t: 0.55, label: 'SQL' }] }),
      panel: [
        { label: 'integration', sub: '120 × 0.75 s', value: '90 s', hot: true },
        { label: 'catches', sub: 'bad query, missing column', value: 'wiring' },
      ],
    },
    {
      title: 'End-to-end: like a user',
      tag: 'End-to-end',
      body: [
        'An **end-to-end test** drives a real browser: add to cart, pay with a sandbox card, see "order placed". Every service runs for real.',
        'It is the most convincing test and the most expensive: about 40 s each, so 15 tests take about 10 minutes. One slow service or timing glitch makes it fail randomly (flaky), so keep only the key journeys.',
      ],
      lines: [4],
      scene: scene({ on: ['e2e'], hot: ['ui', 'chk', 'pay', 'db'], flow: [['ui', 'chk'], ['chk', 'pay'], ['chk', 'db']], packets: [{ id: 'q', from: 'ui', to: 'chk', t: 0.5, label: 'buy' }] }),
      panel: [
        { label: 'end-to-end', sub: '15 × 40 s', value: '10 min', hot: true },
        { label: 'catches', sub: 'broken journeys', value: 'flows' },
      ],
    },
    {
      title: 'Why a pyramid',
      tag: 'Trade-off',
      body: [
        'Add it up: 4 s + 90 s + 600 s. The 15 end-to-end tests cost more time than the other 920 together.',
        'So push each check down to the **lowest level** that can catch it. Flip the shape (lots of browser tests, few unit tests) and the suite gets slow and flaky, and people stop trusting it.',
      ],
      lines: [2, 3, 4, 7, 8],
      scene: scene({ on: ['unit', 'int', 'e2e'], lvl: { unit: 'unit · 4 s', int: 'integration · 90 s', e2e: 'end-to-end · 10 min' } }),
      panel: [
        { label: 'every push', sub: '4 s + 90 s', value: '~1.5 min', hot: true },
        { label: 'before release', sub: '+ 600 s', value: '~11.5 min' },
        { label: 'tests', sub: '800 + 120 + 15', value: 935 },
      ],
    },
    {
      title: 'Contract tests',
      tag: 'Contract',
      body: [
        'Checkout and `pay` are owned by different teams. If `pay` renames `amount` to `amount_cents`, checkout\'s unit tests still pass: they use a fake.',
        'A **contract test** writes down what checkout sends and expects back. The pay team runs that contract in its own pipeline, so the rename fails *their* build before it ships, without an end-to-end run.',
      ],
      lines: [5],
      scene: scene({ hot: ['chk', 'pay'], dim: ['ui', 'db'], tags: { pay: 'field renamed' }, flow: [['chk', 'pay']], packets: [{ id: 'q', from: 'chk', to: 'pay', t: 0.5, label: 'contract' }] }),
      panel: [
        { label: 'contract', sub: 'request + response shape', value: '1 file', hot: true },
        { label: 'runs in', sub: 'both teams\' pipelines', value: '2 CIs' },
        { label: 'time', sub: 'no full stack needed', value: '~2 s' },
      ],
    },
    {
      title: 'Load test: ramp it up',
      tag: 'Load',
      body: [
        'Correct is not enough; it must also survive the sale. A **load test** sends synthetic orders at checkout in a staging copy and raises the rate step by step: 100, 200, 400 req/s… A full ramp takes about 15 minutes.',
        'Up to 400 req/s the p99 latency stays near 120 ms and errors are 0%.',
      ],
      lines: [6],
      scene: scene({ show: ['load', 'ui', 'chk', 'pay', 'db'], hot: ['load', 'chk'], dim: ['ui'], tags: { load: '400 req/s', chk: 'p99 120 ms' }, flow: [['load', 'chk'], ['chk', 'db'], ['chk', 'pay']], packets: [{ id: 'q', from: 'load', to: 'chk', t: 0.5 }] }),
      panel: [
        { label: 'rate', sub: 'synthetic orders', value: '400 req/s', hot: true },
        { label: 'p99', sub: 'latency', value: '120 ms' },
        { label: 'errors', sub: '', value: '0%' },
      ],
    },
    {
      title: 'Find the breaking point',
      tag: 'Load',
      body: [
        'At 650 req/s things fall over: the database **connection pool** (50 connections) is full, requests queue, p99 jumps to 2 s and 5% fail.',
        'That number is the point of the test. Expected Black Friday peak is 300 req/s, so we have about 2× headroom, and we know the first thing to fix (the pool) if we need more.',
      ],
      lines: [6],
      scene: scene({ show: ['load', 'ui', 'chk', 'pay', 'db'], hot: ['load', 'chk'], dark: ['db'], dim: ['ui'], tags: { load: '650 req/s', chk: 'p99 2 s', db: 'pool full' }, flow: [['load', 'chk'], ['chk', 'db']], packets: [{ id: 'q', from: 'chk', to: 'db', t: 0.35, tone: 'dark', label: '5% fail' }] }),
      panel: [
        { label: 'breaks at', sub: 'DB pool 50/50', value: '650 req/s', hot: true },
        { label: 'peak', sub: 'expected Black Friday', value: '300 req/s' },
        { label: 'headroom', sub: '650 ÷ 300', value: '~2.2×' },
      ],
    },
    {
      title: 'A balanced suite',
      tag: 'Result',
      body: [
        'Many fast unit tests, fewer integration tests, a handful of end-to-end journeys, contracts at team borders, and load tests that tell you **where** it breaks.',
        'Each push gets an answer in about 1.5 minutes; the slow checks run before a release.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8],
      scene: scene({ show: ['load', 'ui', 'chk', 'pay', 'db'], on: ['unit', 'int', 'e2e'], tags: { pay: 'contract', db: '650 max' } }),
      panel: [
        { label: 'per push', sub: 'unit + integration + contract', value: '~1.5 min', hot: true },
        { label: 'per release', sub: '+ 10 min e2e + 15 min load', value: '~27 min' },
        { label: 'headroom', sub: 'known, not guessed', value: '2.2×' },
      ],
    },
  ],
}
