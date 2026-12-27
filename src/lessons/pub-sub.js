// Pub/sub: checkout publishes one OrderPlaced event; every interested service gets its own copy.
const N = {
  checkout: { id: 'checkout', x: -310, y: 40, label: 'checkout', size: 72 },
  topic: { id: 'topic', x: -80, y: 40, label: 'orders', size: 56, h: 26 },
  email: { id: 'email', x: 130, y: -130, label: 'email', size: 46 },
  stock: { id: 'stock', x: 190, y: -30, label: 'stock', size: 46 },
  stats: { id: 'stats', x: 200, y: 80, label: 'stats', size: 46 },
  ship: { id: 'ship', x: 160, y: 190, label: 'ship', size: 46 },
  points: { id: 'points', x: 60, y: 280, label: 'points', size: 54 },
}
const SUBS = ['email', 'stock', 'stats', 'ship']
const EDGES = [['checkout', 'topic'], ...[...SUBS, 'points'].map((s) => ['topic', s])]
const DIRECT = SUBS.map((s) => ['checkout', s])
const MAIN = ['checkout', 'topic', ...SUBS]

const scene = ({ show = MAIN, edges = EDGES, hot = [], dim = [], dark = [], mint = [], tags = {}, tagTones = {}, flow = [], edgeTones = {}, packets = [] } = {}) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({
    ...N[k],
    tone: hot.includes(k) ? 'accent' : dark.includes(k) ? 'dark' : mint.includes(k) ? 'mint' : dim.includes(k) ? 'dim' : 'stone',
    tag: tags[k], tagTone: tagTones[k],
  })),
  edges: edges.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    const t = edgeTones[`${a}-${b}`]
    return { from: a, to: b, tone: f ? 'accent' : t ?? (dim.includes(a) || dim.includes(b) || dark.includes(a) || dark.includes(b) ? 'dim' : undefined), flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}]

const fan = (subs, t = 0.55, label) => subs.map((s, i) => ({ id: `c${s}`, from: 'topic', to: s, t, label: i === 0 ? label : undefined }))

export default {
  panelTitle: 'Order events',
  code: [
    '// publisher: checkout',
    "publish('orders', { type: 'OrderPlaced', id: 42 })",
    "reply 'order received'",
    '// broker: one copy per subscription',
    "for sub in subscriptions('orders'):",
    '    sub.enqueue(copy of event)',
    '// each subscriber, at its own pace',
    'on OrderPlaced e:  handle(e); ack(e)',
    "on OrderShipped e: email.send('on its way')",
  ],
  steps: [
    {
      title: 'Checkout calls everyone',
      tag: 'Concept',
      body: [
        'When order 42 is placed, four services care: **email** sends a receipt, **stock** reserves items, **stats** counts the sale, **ship** books a courier.',
        'If checkout calls all four itself, it must know each one, wait for each (~30 ms apiece, so ~120 ms), and decide what to do when one is down. Every new feature means editing checkout.',
      ],
      picture: 'A radio station does not phone each listener; it broadcasts, and whoever is tuned in hears it.',
      lines: [1],
      scene: scene({
        show: ['checkout', ...SUBS], edges: DIRECT, hot: ['checkout'], flow: DIRECT,
        tags: { checkout: '4 calls' }, tagTones: { checkout: 'accent' },
      }),
      panel: [
        { label: 'calls', sub: 'one per service', value: 4, hot: true },
        { label: 'reply', sub: '4 × 30 ms', value: '~120 ms', hot: true },
        { label: 'checkout knows', sub: 'every consumer', value: '4 services' },
      ],
    },
    {
      title: 'Publish once',
      tag: 'Publish',
      body: [
        'Instead, checkout **publishes** one event, `OrderPlaced { id: 42 }`, to the `orders` **topic** on a broker (Kafka, SNS, Pub/Sub…) and replies to the customer.',
        'Checkout no longer knows who listens. Its reply drops to ~5 ms: one write to the broker.',
      ],
      lines: [2, 3],
      scene: scene({
        hot: ['topic'], flow: [['checkout', 'topic']],
        packets: [{ id: 'ev', from: 'checkout', to: 'topic', t: 0.5, label: 'OrderPlaced 42' }],
      }),
      panel: [
        { label: 'publish', sub: 'one broker write', value: '~5 ms', hot: true },
        { label: 'checkout knows', sub: '', value: '1 topic' },
      ],
    },
    {
      title: 'Fan-out to subscribers',
      tag: 'Fan-out',
      body: [
        'Each interested service has a **subscription** to the topic. The broker gives every subscription its own copy of the event.',
        'At 200 orders/s, the topic takes in 200 events/s and hands out 4 × 200 = **800 deliveries/s**.',
      ],
      lines: [5, 6],
      scene: scene({
        hot: SUBS, flow: SUBS.map((s) => ['topic', s]),
        packets: fan(SUBS, 0.55, 'copy'),
      }),
      panel: [
        { label: 'in', sub: 'orders per second', value: '200/s' },
        { label: 'copies', sub: 'one per subscription', value: 4 },
        { label: 'out', sub: '4 × 200', value: '800/s', hot: true },
      ],
    },
    {
      title: 'Topic vs queue',
      tag: 'Compare',
      body: [
        'A plain **queue** gives each message to exactly one consumer. A topic gives each message to every subscription.',
        'The two combine: `email` runs 3 instances that share one subscription, so each event reaches email once, handled by whichever instance is free. Copies across services, sharing within one.',
      ],
      lines: [6, 8],
      scene: scene({
        hot: ['email'], dim: ['stock', 'stats', 'ship'], flow: [['topic', 'email']],
        tags: { email: '3 instances' }, tagTones: { email: 'accent' },
        packets: [{ id: 'cemail', from: 'topic', to: 'email', t: 0.55, label: 'to 1 of 3' }],
      }),
      panel: [
        { label: 'queue', sub: 'each message', value: '1 consumer' },
        { label: 'topic', sub: 'each message', value: 'every sub', hot: true },
        { label: 'email', sub: '3 instances share', value: '1 copy' },
      ],
    },
    {
      title: 'Add a subscriber',
      tag: 'Decouple',
      body: [
        'Marketing wants loyalty **points** for each order. The points team adds a new subscription to `orders` and ships.',
        'Checkout is not touched, not redeployed, not even aware. That is **decoupling**: producers and consumers change independently. Deliveries rise to 5 × 200 = 1,000/s.',
      ],
      lines: [5, 6],
      scene: scene({
        show: [...MAIN, 'points'], mint: ['points'], flow: [['topic', 'points']],
        tags: { points: 'new' }, tagTones: { points: 'accent' },
        packets: [{ id: 'cpoints', from: 'topic', to: 'points', t: 0.55 }],
      }),
      panel: [
        { label: 'checkout changes', sub: 'lines of code', value: 0, hot: true },
        { label: 'subscriptions', sub: '', value: 5 },
        { label: 'out', sub: '5 × 200', value: '1,000/s' },
      ],
    },
    {
      title: 'One subscriber down',
      tag: 'Failure',
      body: [
        'The email service crashes for a minute. Its subscription keeps collecting events: 200 × 60 = **12,000** waiting.',
        'Checkout still replies in ~5 ms and the other subscribers carry on. When email returns it works through the backlog and every receipt still goes out, just late.',
      ],
      lines: [8],
      scene: scene({
        show: [...MAIN, 'points'], dark: ['email'], hot: ['topic'],
        flow: [['checkout', 'topic'], ['topic', 'stock'], ['topic', 'stats'], ['topic', 'ship'], ['topic', 'points']],
        tags: { email: 'down', topic: '12,000 for email' }, tagTones: { topic: 'accent' },
      }),
      panel: [
        { label: 'email backlog', sub: '200/s × 60 s', value: '12,000', hot: true },
        { label: 'checkout reply', sub: 'unaffected', value: '~5 ms' },
        { label: 'other subs', sub: '', value: 'on time' },
      ],
    },
    {
      title: 'Events trigger events',
      tag: 'Event flow',
      body: [
        'Services react and announce in turn. When `ship` books the courier it publishes `OrderShipped 42`; `email` subscribes to that too and sends "on its way".',
        'No service calls another directly. The order moves forward as a chain of **events**: placed → shipped → emailed.',
      ],
      lines: [9],
      scene: scene({
        show: [...MAIN, 'points'], hot: ['ship', 'email'], flow: [['ship', 'topic'], ['topic', 'email']],
        packets: [
          { id: 'ev', from: 'ship', to: 'topic', t: 0.45, label: 'OrderShipped 42' },
          { id: 'cemail', from: 'topic', to: 'email', t: 0.6 },
        ],
      }),
      panel: [
        { label: '1', sub: 'checkout', value: 'OrderPlaced' },
        { label: '2', sub: 'ship', value: 'OrderShipped', hot: true },
        { label: '3', sub: 'email', value: 'on its way' },
      ],
    },
    {
      title: 'What it costs',
      tag: 'Result',
      body: [
        'Checkout went from ~120 ms and 4 dependencies to ~5 ms and 1. New consumers plug in freely, and one slow or broken consumer no longer hurts the others.',
        'The price: things happen **eventually**, not instantly; a flow is harder to trace across services; events can arrive twice (handlers must be idempotent); and event formats become a contract you must version carefully.',
      ],
      lines: [2, 5, 8],
      scene: scene({
        show: [...MAIN, 'points'], mint: ['checkout'],
        tags: { checkout: '5 ms', topic: '1,000/s out' }, tagTones: { checkout: 'accent' },
      }),
      panel: [
        { label: 'checkout reply', sub: 'was ~120 ms', value: '~5 ms', hot: true },
        { label: 'dependencies', sub: 'was 4', value: '1 topic' },
        { label: 'delivery', sub: 'may repeat', value: 'at least once' },
      ],
    },
  ],
}
