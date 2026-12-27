// Monolith vs microservices: one shop with four areas (users, catalog, orders, payments), 40 engineers.
// The same node ids glide from a tight cluster (one process) to separate services with their own databases.
const MONO = {
  gw: { x: -260, y: 20, label: 'gw', size: 40 },
  ord: { x: -80, y: 20, label: 'orders', size: 46, h: 22 },
  usr: { x: 0, y: -40, label: 'users', size: 46, h: 22 },
  pay: { x: 0, y: 80, label: 'pay', size: 46, h: 22 },
  cat: { x: 80, y: 20, label: 'catalog', size: 46, h: 22 },
  db: { x: 230, y: 20, label: 'DB', size: 56, h: 32 },
}
const MICRO = {
  gw: { x: -270, y: 20, label: 'gw', size: 40 },
  usr: { x: -100, y: -120, label: 'users', size: 46, h: 22 },
  cat: { x: -100, y: 160, label: 'catalog', size: 46, h: 22 },
  ord: { x: 20, y: 20, label: 'orders', size: 46, h: 22 },
  pay: { x: 170, y: 20, label: 'pay', size: 46, h: 22 },
  db: { x: 170, y: -110, label: 'DB', size: 56, h: 32 },
  dbU: { x: 30, y: -200, label: 'db', size: 40, h: 26 },
  dbC: { x: 30, y: 240, label: 'db', size: 40, h: 26 },
  dbO: { x: 130, y: 130, label: 'db', size: 40, h: 26 },
  dbP: { x: 310, y: 20, label: 'db', size: 40, h: 26 },
}
const MONO_EDGES = [['gw', 'ord'], ['ord', 'usr'], ['ord', 'pay'], ['pay', 'db'], ['cat', 'db']]
const MICRO_EDGES = [['gw', 'usr'], ['gw', 'cat'], ['gw', 'ord'], ['usr', 'dbU'], ['cat', 'dbC'], ['ord', 'dbO'], ['pay', 'dbP']]

// One graph layer. edges: [a, b, mode] with mode 'flow' | 'back' | a tone. tags: text or [text, tone].
const scene = ({ L = MICRO, show, tone = {}, tags = {}, edges, packets = [], extra = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => {
    const t = Array.isArray(tags[k]) ? tags[k] : [tags[k]]
    return { id: k, ...L[k], tone: tone[k] || 'stone', tag: t[0], tagTone: t[1] }
  }),
  // later entries for the same pair override earlier ones
  edges: [...new Map(edges.map((e) => [e[0] + '-' + e[1], e])).values()].map(([a, b, m]) => ({
    from: a, to: b, tone: m === 'flow' || m === 'back' ? 'accent' : m,
    flow: m === 'flow' ? true : m === 'back' ? 'back' : undefined,
  })),
  packets,
}, ...extra]
const monoShow = ['gw', 'usr', 'cat', 'ord', 'pay', 'db']
const microShow = ['gw', 'usr', 'cat', 'ord', 'pay', 'dbU', 'dbC', 'dbO', 'dbP']
const caption = (text) => ({ type: 'text', id: 'cap', at: [0, 160], text, cls: 'ftitle' })
const mono = (o) => scene({ L: MONO, show: monoShow, edges: MONO_EDGES, ...o, extra: [caption('one process · one deploy'), ...(o.extra || [])] })

export default {
  panelTitle: 'The shop',
  code: [
    '// monolith: one process, one database',
    'placeOrder(cart):',
    '    user ← users.get(cart.userId)        // function call, ~0.0001 ms',
    '    begin transaction',
    '        orders.insert(cart); payments.charge(cart)',
    '    commit                                // all or nothing',
    '// microservices: one service per team, own data',
    'placeOrder(cart):                         // inside orders service',
    '    user ← GET users-svc/users/{id}        // network, ~1 ms, can fail',
    '    orders.insert(cart)                    // orders\' own database',
    '    POST pay-svc/charge                    // no shared transaction',
  ],
  steps: [
    {
      title: 'One deployable',
      tag: 'Concept',
      body: [
        'An online shop has four areas: users, catalog, orders and payments. In a **monolith** they are modules of one program, built and deployed together, sharing one database.',
        'This is how almost every product starts, and for good reason.',
      ],
      picture: 'One big restaurant kitchen: every cook shares the same stoves, fridge and opening hours.',
      lines: [1, 2],
      scene: mono({ tone: { usr: 'blush', cat: 'blush', ord: 'blush', pay: 'blush' } }),
      panel: [
        { label: 'deployables', sub: '', value: 1, hot: true },
        { label: 'databases', sub: '', value: 1 },
        { label: 'engineers', sub: 'today', value: 8 },
      ],
    },
    {
      title: 'What a monolith does well',
      tag: 'Strength',
      body: [
        'Orders asks users for a name with a plain **function call**: about 0.0001 ms, and it cannot get lost on a network.',
        'Saving the order and charging the card happen in one database transaction: both happen, or neither. One thing to build, deploy, log and debug.',
      ],
      lines: [3, 4, 5, 6],
      scene: mono({
        tone: { ord: 'accent', db: 'blush' }, tags: { db: '1 txn' },
        edges: [...MONO_EDGES, ['gw', 'ord', 'flow'], ['ord', 'usr', 'flow'], ['ord', 'pay', 'flow'], ['pay', 'db', 'flow']],
      }),
      panel: [
        { label: 'call cost', sub: 'in-process', value: '~0.0001 ms', hot: true },
        { label: 'consistency', sub: 'one transaction', value: 'all or nothing' },
      ],
    },
    {
      title: 'Growing pains',
      tag: 'Problem',
      body: [
        'Two years later, 40 engineers in 4 teams work in the same code. Every change waits for the weekly release, and the build and tests take 45 minutes.',
        'Worse, a memory leak in payments crashes the whole process, so the **catalog goes down too** even though nobody touched it.',
      ],
      lines: [1],
      scene: mono({
        tone: { pay: 'accent', usr: 'dark', cat: 'dark', ord: 'dark' }, tags: { pay: ['leak', 'accent'], cat: 'down' },
        edges: [...MONO_EDGES, ['gw', 'ord', 'ghost']],
      }),
      panel: [
        { label: 'engineers', sub: '4 teams', value: 40, hot: true },
        { label: 'releases', sub: 'shared train', value: '1 / week' },
        { label: 'blast radius', sub: 'one bug', value: 'everything' },
      ],
    },
    {
      title: 'Split along team lines',
      tag: 'Split',
      body: [
        'With **microservices**, each area becomes its own service, run by one team of about 10. Each one builds, deploys and scales on its own, several times a day if it likes.',
        'A gateway (`gw`) routes `/users` to users, `/products` to catalog and so on. A crash in pay now stays in pay.',
      ],
      lines: [7],
      scene: scene({
        show: [...microShow.slice(0, 5), 'db'],
        tone: { usr: 'blush', cat: 'blush', ord: 'blush', pay: 'accent' }, tags: { pay: 'own deploy', db: 'still shared' },
        edges: [['gw', 'usr', 'flow'], ['gw', 'cat', 'flow'], ['gw', 'ord', 'flow'], ['ord', 'pay'], ['usr', 'db', 'dim'], ['ord', 'db', 'dim'], ['pay', 'db', 'dim']],
      }),
      panel: [
        { label: 'deployables', sub: 'one per team', value: 4, hot: true },
        { label: 'releases', sub: 'per team', value: 'any time' },
      ],
    },
    {
      title: 'Each service owns its data',
      tag: 'Data',
      body: [
        'Sharing one database would tie the teams together again: one schema change could break four services. So each service gets **its own database**, and nobody else reads its tables.',
        'When orders needs a customer\'s email, it asks the users service through its API.',
      ],
      lines: [9, 10],
      scene: scene({
        show: microShow,
        tone: { dbU: 'blush', dbC: 'blush', dbO: 'blush', dbP: 'blush', ord: 'accent' },
        edges: [...MICRO_EDGES, ['ord', 'usr', 'flow'], ['ord', 'pay']],
        packets: [{ id: 'm', from: 'ord', to: 'usr', t: 0.5, label: 'GET email' }],
      }),
      panel: [
        { label: 'databases', sub: 'one per service', value: 4, hot: true },
        { label: 'shared tables', sub: '', value: 0 },
      ],
    },
    {
      title: 'The network tax',
      tag: 'Cost',
      body: [
        'Calls that were 0.0001 ms are now network hops of about **1 ms** each, and each can time out or fail. A checkout makes 3 of them: users, catalog, pay.',
        'Saving the order and charging the card are in different databases, so there is no single transaction any more. You need timeouts, retries, tracing and sagas to cope.',
      ],
      lines: [9, 11],
      scene: scene({
        show: microShow,
        tone: { ord: 'accent', pay: 'blush' }, tags: { ord: '3 hops', pay: ['no txn', 'accent'] },
        edges: [...MICRO_EDGES, ['ord', 'usr', 'flow'], ['ord', 'cat', 'flow'], ['ord', 'pay', 'flow']],
        packets: [
          { id: 'm', from: 'ord', to: 'usr', t: 0.5, label: '1 ms' },
          { id: 'm2', from: 'ord', to: 'cat', t: 0.5, label: '1 ms' },
          { id: 'm3', from: 'ord', to: 'pay', t: 0.5, label: '1 ms' },
        ],
      }),
      panel: [
        { label: 'per call', sub: 'was ~0.0001 ms', value: '~1 ms' },
        { label: 'checkout', sub: '3 hops', value: '+3 ms', hot: true },
        { label: 'failure modes', sub: 'per hop', value: 'timeout, retry' },
      ],
    },
    {
      title: 'When to split',
      tag: 'Decide',
      body: [
        'Split when the pain is real: teams blocking each other\'s releases, or parts with very different load. Catalog serves 5,000 reads/s while pay handles 50 writes/s, so they want different scaling.',
        'Before that, keep a **modular monolith**: one deployable with clean module boundaries, so a later split is a cut along a line you already drew.',
      ],
      lines: [7],
      scene: scene({
        show: microShow,
        tone: { cat: 'accent', pay: 'blush' }, tags: { cat: ['5000/s', 'accent'], pay: '50/s' },
        edges: [...MICRO_EDGES, ['gw', 'cat', 'flow'], ['ord', 'usr'], ['ord', 'pay']],
      }),
      panel: [
        { label: 'catalog', sub: 'reads', value: '5000 / s', hot: true },
        { label: 'pay', sub: 'writes', value: '50 / s' },
        { label: 'split when', sub: 'teams block, load differs', value: 'pain is real' },
      ],
    },
    {
      title: 'The trade-off',
      tag: 'Result',
      body: [
        'A monolith gives simple deploys, ~0 ms calls and real transactions. Microservices give **independent teams**, independent deploys and contained failures.',
        'You pay with ~1 ms per hop, no cross-service transactions, and far more moving parts: 4 services and 4 databases to run, watch and secure instead of 1 and 1.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      scene: scene({
        show: microShow,
        tone: { usr: 'mint', cat: 'mint', ord: 'mint', pay: 'mint' },
        edges: [...MICRO_EDGES, ['ord', 'usr'], ['ord', 'cat'], ['ord', 'pay']],
      }),
      panel: [
        { label: 'monolith', sub: '1 deploy · 1 DB', value: 'simple', hot: true },
        { label: 'microservices', sub: '4 deploys · 4 DBs', value: 'independent' },
        { label: 'cost per hop', sub: 'network', value: '~1 ms' },
      ],
    },
  ],
}
