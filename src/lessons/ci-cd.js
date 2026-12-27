// System design: shipping the checkout service. Top: the pipeline as a row of stages.
// Bottom: production. Blue row = servers running v1, green row = the new v2 pool.
const N = {
  users: { id: 'users', x: -330, y: 120, label: 'users', size: 44 },
  lb: { id: 'lb', x: -190, y: 120, label: 'LB', size: 46 },
  flags: { id: 'flags', x: 250, y: -130, label: 'flags', size: 44 },
  b1: { id: 'b1', x: -20, y: 10, label: 'v1', size: 42 },
  b2: { id: 'b2', x: 110, y: 10, label: 'v1', size: 42 },
  b3: { id: 'b3', x: 240, y: 10, label: 'v1', size: 42 },
  g1: { id: 'g1', x: -20, y: 240, label: 'v2', size: 42 },
  g2: { id: 'g2', x: 110, y: 240, label: 'v2', size: 42 },
  g3: { id: 'g3', x: 240, y: 240, label: 'v2', size: 42 },
}
const BLUE = ['b1', 'b2', 'b3'], GREEN = ['g1', 'g2', 'g3']
const EDGES = [['users', 'lb'], ...BLUE.map((b) => ['lb', b]), ...GREEN.map((g) => ['lb', g]), ...BLUE.map((b) => ['flags', b])]
const PROD = ['users', 'lb', ...BLUE]

// Pipeline stages. `done` stages are dark, `now` stages are coral.
const STAGES = ['git', 'bld', 'test', 'img', 'stg', 'prod']
const NAMES = ['commit', 'build', 'tests', 'image', 'staging', 'prod']
const pipe = (done = 0, now = []) => ({
  type: 'array', id: 'pipe', at: [-250, -200], index: true, labels: NAMES,
  cells: STAGES.map((v, i) => ({ v, tone: now.includes(i) ? 'accent' : i < done ? 'dark' : 'stone' })),
})

const scene = ({ done = 0, now = [], show = PROD, hot = [], dim = [], dark = [], blush = [], labels = {}, tags = {}, flow = [], ghost = [], packets = [] }) => [
  pipe(done, now),
  {
    type: 'graph', id: 'prod',
    nodes: show.map((k) => ({
      ...N[k], label: labels[k] ?? N[k].label, tag: tags[k],
      tone: hot.includes(k) ? 'accent' : dark.includes(k) ? 'dark' : blush.includes(k) ? 'blush' : dim.includes(k) ? 'dim' : 'stone',
    })),
    edges: EDGES.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
      const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
      const g = ghost.some((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
      return { from: a, to: b, tone: f ? 'accent' : g ? 'ghost' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
    }),
    packets,
  },
]
const toBlue = BLUE.map((b) => ['lb', b])

export default {
  panelTitle: 'Release',
  code: [
    'on merge to main:',
    '    build            // compile once               ~2 min',
    '    test             // unit + integration + contract ~6 min',
    '    package image    // checkout:v2, promoted as-is ~1 min',
    '    deploy staging + smoke tests                 ~3 min',
    'deploy to production, pick one:',
    '    rolling:    swap servers one at a time',
    '    blue-green: start a v2 pool, flip the LB',
    '    canary:     5% → v2; errors > 1% for 2 min → roll back',
    'release features separately with flags',
  ],
  steps: [
    {
      title: 'From merge to production',
      tag: 'Concept',
      body: [
        'The checkout team merges about 30 changes a day. Production runs v1 on three servers behind a load balancer, serving 1,800 req/s (600 each).',
        'A **pipeline** turns every merge into a tested, deployable package automatically, and a deploy strategy gets it in front of users without breaking them.',
      ],
      picture: 'A factory line: every car goes through the same stations, and the last station is a careful test drive.',
      lines: [1],
      scene: scene({ now: [0], tags: { lb: '1,800 req/s' } }),
      panel: [
        { label: 'merges', sub: 'per day', value: 30, hot: true },
        { label: 'traffic', sub: '3 servers × 600', value: '1,800 req/s' },
      ],
    },
    {
      title: 'CI: build and test',
      tag: 'CI',
      body: [
        '**Continuous integration**: every merge is built and tested on a clean machine, not on someone\'s laptop. Build takes about 2 minutes, the unit, integration and contract tests about 6.',
        'A red stage stops the line. The author gets the failure within minutes, while the change is still fresh in their head.',
      ],
      lines: [2, 3],
      scene: scene({ done: 1, now: [1, 2] }),
      panel: [
        { label: 'build', sub: '', value: '2 min', hot: true },
        { label: 'tests', sub: 'unit + integration + contract', value: '6 min', hot: true },
        { label: 'so far', sub: '', value: '8 min' },
      ],
    },
    {
      title: 'Package once, promote',
      tag: 'CD',
      body: [
        'The pipeline builds one image, `checkout:v2`, and pushes that exact image through staging and on to production. Never rebuild per environment, or prod runs bytes nobody tested.',
        'Staging is a small copy of production; a few **smoke tests** check that the app starts and checkout works. Total pipeline: 2 + 6 + 1 + 3 = 12 minutes.',
      ],
      lines: [4, 5],
      scene: scene({ done: 3, now: [3, 4] }),
      panel: [
        { label: 'image', sub: 'checkout:v2', value: '1 min' },
        { label: 'staging', sub: 'smoke tests', value: '3 min', hot: true },
        { label: 'pipeline', sub: '2 + 6 + 1 + 3', value: '12 min' },
      ],
    },
    {
      title: 'Rolling update',
      tag: 'Rolling',
      body: [
        'The simplest deploy: take one server out of the LB, swap it to v2, put it back, repeat. No extra machines needed.',
        'While one server is swapping, the other two carry 900 req/s each, so you need that headroom. v1 and v2 also serve side by side for a while, so they must be compatible.',
      ],
      lines: [6, 7],
      scene: scene({ done: 5, now: [5], hot: ['b1'], labels: { b1: 'v2' }, tags: { b1: 'swapping', b2: '900', b3: '900' }, ghost: [['lb', 'b1']], flow: [['lb', 'b2'], ['lb', 'b3']] }),
      panel: [
        { label: 'per server', sub: '1,800 ÷ 2 while one swaps', value: '900 req/s', hot: true },
        { label: 'rollback', sub: 'roll forward again with v1', value: 'slow' },
      ],
    },
    {
      title: 'Blue-green',
      tag: 'Blue-green',
      body: [
        '**Blue-green**: start a whole second pool (green) running v2 next to the live blue pool. Warm it up and test it, then flip the LB so all traffic moves at once.',
        'Rollback is flipping back, which takes seconds, because blue is still running. The price is double the servers during the deploy.',
      ],
      lines: [6, 8],
      scene: scene({ done: 5, now: [5], show: [...PROD, ...GREEN], hot: GREEN, dim: BLUE, tags: { b2: 'standby', lb: 'flip' }, flow: GREEN.map((g) => ['lb', g]), ghost: toBlue }),
      panel: [
        { label: 'servers', sub: '3 blue + 3 green', value: 6, hot: true },
        { label: 'rollback', sub: 'flip LB back', value: '~5 s' },
      ],
    },
    {
      title: 'Canary: 5% first',
      tag: 'Canary',
      body: [
        'A **canary** sends a small slice of real traffic to v2 first. The LB gives one v2 server 5% of requests: 90 of the 1,800 req/s.',
        'The pipeline watches the canary\'s error rate and latency next to the v1 servers. If they look the same, the share steps up every 15 minutes: 5% → 25% → 50% → 100%.',
      ],
      lines: [6, 9],
      scene: scene({ done: 5, now: [5], show: [...PROD, 'g1'], hot: ['g1'], tags: { g1: '5% · 90 req/s', lb: '1,800 req/s' }, flow: [['lb', 'g1'], ...toBlue], packets: [{ id: 'c', from: 'lb', to: 'g1', t: 0.5 }] }),
      panel: [
        { label: 'canary', sub: '5% of 1,800', value: '90 req/s', hot: true },
        { label: 'v1', sub: 'the other 95%', value: '1,710 req/s' },
        { label: 'baseline errors', sub: 'v1', value: '0.2%' },
      ],
    },
    {
      title: 'Automatic rollback',
      tag: 'Canary',
      body: [
        'This v2 has a bug: the canary\'s error rate climbs to 3%. The rule "errors above 1% for 2 minutes" trips and the pipeline **rolls back** on its own: weight to 0, canary drained.',
        'In those 2 minutes about 90 × 120 × 3% ≈ 324 requests failed. Shipping straight to all servers would have failed about 6,480: twenty times more.',
      ],
      lines: [9],
      scene: scene({ done: 5, show: [...PROD, 'g1'], dark: ['g1'], hot: ['lb'], tags: { g1: 'errors 3%', lb: 'roll back' }, ghost: [['lb', 'g1']], flow: toBlue, packets: [{ id: 'c', from: 'lb', to: 'g1', t: 0.5, tone: 'dark', label: 'weight 0' }] }),
      panel: [
        { label: 'failed', sub: '90 × 120 s × 3%', value: 324, hot: true },
        { label: 'if 100% rollout', sub: '1,800 × 120 s × 3%', value: '6,480' },
        { label: 'human needed', sub: 'to roll back', value: 'no' },
      ],
    },
    {
      title: 'Feature flags',
      tag: 'Flags',
      body: [
        'Deploying code and releasing a feature are different things. The new one-click pay ships to all servers **switched off**, behind a feature flag.',
        'The servers read the flag service. Turn it on for staff, then 1% of users, then everyone. If it misbehaves, turn it off in seconds; no deploy needed.',
      ],
      lines: [10],
      scene: scene({ done: 6, show: [...PROD, 'flags'], hot: ['flags'], blush: BLUE, labels: { b1: 'v2', b2: 'v2', b3: 'v2' }, tags: { flags: 'oneClick: 1%' }, flow: BLUE.map((b) => ['flags', b]) }),
      panel: [
        { label: 'oneClick', sub: 'staff → 1% → all', value: '1%', hot: true },
        { label: 'turn off', sub: 'flag flip, no deploy', value: '~5 s' },
      ],
    },
    {
      title: 'Small, safe, often',
      tag: 'Result',
      body: [
        'A 12-minute pipeline, one image promoted unchanged, a canary that **rolls itself back**, and flags to switch features without deploying.',
        'Small changes shipped often are easier to test, easier to watch and cheaper to undo than one big monthly release.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 9, 10],
      scene: scene({ done: 6, show: [...PROD, 'flags'], labels: { b1: 'v2', b2: 'v2', b3: 'v2' }, tags: { lb: '1,800 req/s' } }),
      panel: [
        { label: 'merge → prod', sub: 'pipeline + canary ramp', value: '~1 h', hot: true },
        { label: 'bad canary', sub: 'rolled back in', value: '2 min' },
        { label: 'bad feature', sub: 'flag off in', value: '~5 s' },
      ],
    },
  ],
}
