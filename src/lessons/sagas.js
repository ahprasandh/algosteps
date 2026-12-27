// Sagas: one order spread over four services, compensated backwards when shipping fails.
const N = {
  user: { id: 'user', x: -330, y: 40, label: 'user', size: 40 },
  saga: { id: 'saga', x: -170, y: 40, label: 'saga', size: 50, h: 24 },
  order: { id: 'order', x: 40, y: -130, label: 'order', size: 48 },
  pay: { id: 'pay', x: 70, y: -20, label: 'pay', size: 48 },
  inv: { id: 'inv', x: 70, y: 100, label: 'stock', size: 48 },
  ship: { id: 'ship', x: 40, y: 210, label: 'ship', size: 48 },
  bus: { id: 'bus', x: 260, y: 40, label: 'events', size: 56, h: 22 },
}
const EDGES = [
  ['user', 'saga'], ['user', 'order'], ['saga', 'order'], ['saga', 'pay'], ['saga', 'inv'], ['saga', 'ship'],
  ['order', 'bus'], ['pay', 'bus'], ['inv', 'bus'], ['ship', 'bus'],
]
const ORCH = ['user', 'saga', 'order', 'pay', 'inv', 'ship']
const CHOREO = ['user', 'order', 'pay', 'inv', 'ship', 'bus']

// Saga log: one cell per local step, toned by its state.
const log = (tones, hot) => ({
  type: 'array', id: 'log', at: [-300, 200], title: 'saga log', start: 1,
  cells: ['ord', 'pay', 'stk', 'shp'].map((v, i) => ({ v, tone: tones[i] || 'ghost' })), hot: hot === undefined ? [] : [hot],
})

// Build the graph: `tone` map per node, `tags`, `flow` edges [from, to, tone?], travelling `packets`, extra layers.
const scene = ({ tone = {}, tags = {}, tagTone = {}, flow = [], edge = {}, packets = [], show = ORCH, extra = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({ ...N[k], tone: tone[k] || 'stone', tag: tags[k], tagTone: tagTone[k] })),
  edges: EDGES.filter(([a, b]) => show.includes(a) && show.includes(b) && !(a === 'user' && b === 'order' && show.includes('saga'))).map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    return { from: a, to: b, tone: f ? f[2] || 'accent' : edge[`${a}-${b}`], flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}, ...extra]

export default {
  panelTitle: 'Order #1042',
  code: [
    'placeOrder(order):              // order #1042, $80, 2 mugs',
    '    createOrder(order)          // undo: cancelOrder',
    '    chargeCard($80)             // undo: refund($80)',
    '    reserveStock(2 mugs)        // undo: releaseStock(2)',
    '    bookCourier(order)          // last step, no undo',
    '    on failure at step k:',
    '        for j from k − 1 down to 1:',
    '            undo(j)             // retried until it succeeds',
  ],
  steps: [
    {
      title: 'One order, four databases',
      tag: 'Concept',
      body: [
        'Order **#1042** buys 2 mugs for $80. Four services take part: order, payment, stock and shipping. Each owns its **own database**.',
        'In a monolith one database transaction would cover it all. Here there is no single transaction that spans four databases, so we need another way to keep them consistent.',
      ],
      picture: 'Booking a trip: flight, hotel and car are separate bookings. If the car falls through, you cancel the hotel and the flight yourself.',
      lines: [1],
      scene: scene({ tone: { user: 'accent' }, tags: { order: 'DB', pay: 'DB', inv: 'DB', ship: 'DB' }, tagTone: { order: 'quiet', pay: 'quiet', inv: 'quiet', ship: 'quiet' }, extra: [log({})] }),
      panel: [
        { label: 'order', sub: '2 mugs', value: '$80', hot: true },
        { label: 'services', sub: 'each with its own DB', value: 4 },
      ],
    },
    {
      title: 'Why not one big lock?',
      tag: 'Compare',
      body: [
        '**Two-phase commit** (2PC) asks every service to lock its rows and vote "ready", then a coordinator says "commit" to all.',
        'Locks are held across the slowest service and the network. If the coordinator dies between the phases, everyone waits with rows locked. Many queues and cloud databases do not support it at all.',
      ],
      lines: [1],
      scene: scene({ tone: { saga: 'accent', order: 'blush', pay: 'blush', inv: 'blush', ship: 'blush' }, tags: { saga: 'coordinator', order: 'lock', pay: 'lock', inv: 'lock', ship: 'lock' }, edge: { 'saga-order': 'ghost', 'saga-pay': 'ghost', 'saga-inv': 'ghost', 'saga-ship': 'ghost' }, extra: [log({})] }),
      panel: [
        { label: '2PC locks', sub: 'held across 4 services', value: '~200 ms', hot: true },
        { label: 'coordinator down', sub: 'rows stay locked', value: 'stuck' },
      ],
    },
    {
      title: 'Step 1: create the order',
      tag: 'Step',
      body: [
        'A **saga** is a list of local transactions, each committed on its own, each with an undo step called a **compensation**.',
        'The saga orchestrator starts with the order service, which saves #1042 with status `PENDING`. Other services can already see it, so the status says "not final yet".',
      ],
      lines: [2],
      scene: scene({ tone: { order: 'accent', saga: 'blush' }, tags: { order: 'PENDING' }, flow: [['user', 'saga'], ['saga', 'order']], packets: [{ id: 'm', from: 'saga', to: 'order', t: 0.6, label: 'create' }], extra: [log({ 0: 'accent' }, 0)] }),
      panel: [
        { label: 'order #1042', sub: 'committed locally', value: 'PENDING', hot: true },
        { label: 'steps done', sub: 'of 4', value: 1 },
      ],
    },
    {
      title: 'Step 2 and 3: pay, reserve',
      tag: 'Step',
      body: [
        'The orchestrator calls payment, which charges **$80** and commits. Then stock reserves **2 mugs** and commits.',
        'Each step is short and only locks its own rows for a few milliseconds. The saga log records every step done, so a crashed orchestrator can pick up where it left off.',
      ],
      lines: [3, 4],
      scene: scene({ tone: { order: 'mint', pay: 'mint', inv: 'accent', saga: 'blush' }, tags: { order: 'PENDING', pay: '−$80', inv: '−2' }, flow: [['saga', 'inv']], packets: [{ id: 'm', from: 'saga', to: 'inv', t: 0.6, label: 'reserve' }], extra: [log({ 0: 'mint', 1: 'mint', 2: 'accent' }, 2)] }),
      panel: [
        { label: 'charged', sub: 'card', value: '$80', hot: true },
        { label: 'reserved', sub: 'mugs', value: 2 },
        { label: 'steps done', sub: 'of 4', value: 3 },
      ],
    },
    {
      title: 'Step 4 fails',
      tag: 'Failure',
      body: [
        'Shipping cannot book a courier for the address. Its local transaction fails, so nothing changed in the shipping database.',
        'But $80 is charged and 2 mugs are held. We cannot roll those back: they are already **committed**. We must undo them with new actions.',
      ],
      lines: [5, 6],
      scene: scene({ tone: { order: 'mint', pay: 'mint', inv: 'mint', ship: 'dark', saga: 'blush' }, tags: { ship: 'no courier', pay: '−$80', inv: '−2' }, flow: [['saga', 'ship', 'dim']], packets: [{ id: 'm', from: 'saga', to: 'ship', t: 0.75, tone: 'dark' }], extra: [log({ 0: 'mint', 1: 'mint', 2: 'mint', 3: 'dark' }, undefined)] }),
      panel: [
        { label: 'failed at', sub: 'bookCourier', value: 'step 4', hot: true },
        { label: 'to undo', sub: 'steps 3, 2, 1', value: 3 },
      ],
    },
    {
      title: 'Compensate backwards',
      tag: 'Undo',
      body: [
        'The orchestrator walks the log **backwards**: release the 2 mugs, refund the $80, then mark the order `CANCELLED`.',
        'A compensation is a new business action, not a time machine: the customer sees a charge and a refund. Each one must be safe to **retry**, because it is retried until it succeeds.',
      ],
      lines: [7, 8],
      scene: scene({ tone: { order: 'blush', pay: 'blush', inv: 'blush', ship: 'dark', saga: 'accent' }, tags: { inv: '+2', pay: 'refund', order: 'CANCELLED' }, tagTone: { inv: 'accent', pay: 'accent', order: 'accent' }, flow: [['saga', 'inv'], ['saga', 'pay'], ['saga', 'order']], packets: [{ id: 'm', from: 'saga', to: 'pay', t: 0.55, label: 'undo' }], extra: [log({ 0: 'blush', 1: 'blush', 2: 'blush', 3: 'dark' }, 1)] }),
      panel: [
        { label: 'released', sub: 'mugs back on shelf', value: '+2', hot: true },
        { label: 'refunded', sub: 'card', value: '$80' },
        { label: 'order #1042', sub: 'final state', value: 'CANCELLED' },
      ],
    },
    {
      title: 'Choreography instead',
      tag: 'Compare',
      body: [
        'With **choreography** there is no orchestrator. Each service listens for events and reacts: `OrderCreated` → payment charges → `PaymentDone` → stock reserves, and so on.',
        'On failure, shipping emits `ShippingFailed`, and stock and payment each run their own undo when they hear it.',
      ],
      lines: [6, 7],
      scene: scene({ show: CHOREO, tone: { bus: 'accent', ship: 'dark' }, tags: { bus: 'ShippingFailed' }, tagTone: { bus: 'accent' }, flow: [['ship', 'bus'], ['bus', 'inv'], ['bus', 'pay']], edge: { 'user-order': 'dim' }, packets: [{ id: 'm', from: 'ship', to: 'bus', t: 0.5 }] }),
      panel: [
        { label: 'orchestrator', sub: 'none', value: '0', hot: true },
        { label: 'events', sub: 'per happy order', value: 4 },
      ],
    },
    {
      title: 'Which one to pick',
      tag: 'Result',
      body: [
        '**Orchestration** puts the whole flow in one place: easy to read, test and monitor, at the cost of one more service. **Choreography** keeps services loosely coupled but the flow is scattered across listeners and gets hard to follow past 4–5 steps.',
        'Either way you trade isolation for availability: others may briefly see `PENDING` data, and every step needs an idempotent compensation.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8],
      scene: scene({ tone: { saga: 'accent', order: 'mint', pay: 'mint', inv: 'mint', ship: 'mint' }, tags: { saga: 'flow lives here' }, extra: [log({ 0: 'mint', 1: 'mint', 2: 'mint', 3: 'mint' })] }),
      panel: [
        { label: 'local commits', sub: 'happy path', value: 4, hot: true },
        { label: 'compensations', sub: 'worst case', value: 3 },
        { label: 'locks held', sub: 'per step', value: '~ms' },
      ],
    },
  ],
}
