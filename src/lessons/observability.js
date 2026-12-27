// Observability: a checkout that got slow. Metrics say *that*, a trace says *where*, logs say *why*.
const N = {
  user: { id: 'user', x: -330, y: 40, label: 'user', size: 40 },
  gw: { id: 'gw', x: -180, y: 40, label: 'gw', size: 46, h: 22 },
  cart: { id: 'cart', x: -20, y: -90, label: 'cart', size: 44, h: 22 },
  inv: { id: 'inv', x: -20, y: 40, label: 'inv', size: 44, h: 22 },
  pay: { id: 'pay', x: -20, y: 170, label: 'pay', size: 44, h: 22 },
  bank: { id: 'bank', x: 140, y: 170, label: 'bank', size: 48, h: 28 },
  obs: { id: 'obs', x: 160, y: -40, label: 'obs', size: 52, h: 30 },
}
const BASE = [['user', 'gw'], ['gw', 'cart'], ['gw', 'inv'], ['gw', 'pay'], ['pay', 'bank']]
const SHIP = [['cart', 'obs', 'flow'], ['inv', 'obs', 'flow'], ['pay', 'obs', 'flow']]

// One graph layer. edges: [a, b, mode] with mode 'flow' | 'back' | a tone. tags: text or [text, tone].
const scene = ({ tone = {}, tags = {}, edges = BASE, packets = [], extra = [], show = Object.keys(N) }) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => {
    const t = Array.isArray(tags[k]) ? tags[k] : [tags[k]]
    return { ...N[k], tone: tone[k] || 'stone', tag: t[0], tagTone: t[1] }
  }),
  edges: edges.map(([a, b, m]) => ({
    from: a, to: b, tone: m === 'flow' || m === 'back' ? 'accent' : m,
    flow: m === 'flow' ? true : m === 'back' ? 'back' : undefined,
  })),
  packets,
}, ...extra]

const AT = [-330, 300]
// p99 latency of /checkout, one bar per minute.
const P99 = [300, 310, 290, 1900, 2100, 2100, 2050, 2100]
const p99Bars = (range) => ({
  type: 'array', id: 'chart', at: AT, bars: true, barScale: 0.02, cell: 30, gap: 16, title: 'p99 ms / min',
  labels: P99.map((_, i) => `${i + 1}m`),
  cells: P99.map((v) => ({ v, tone: v > 1000 ? 'accent' : 'stone' })),
  range,
})

export default {
  panelTitle: '/checkout',
  code: [
    'handle(req):',
    '    traceId ← req.header("trace") or newId()',
    '    span ← tracer.start("checkout", traceId)',
    '    metrics.count("checkout.requests")',
    '    r ← pay.call(req, header trace: traceId)',
    '    span.end()',
    '    metrics.histogram("checkout.ms", span.duration)',
    '    if r failed: metrics.count("checkout.errors")',
    '    log.info("checkout", traceId, r.status, span.duration)',
    'alert when p99(checkout.ms) > 1000 for 5 min',
    'alert when errors ÷ requests > 1% for 5 min',
  ],
  steps: [
    {
      title: 'Checkout feels slow',
      tag: 'Concept',
      body: [
        'Users say checkout hangs. The request passes the gateway, then cart, inventory and payments, which calls a bank. 30 servers in all, and you cannot watch each one by hand.',
        '**Observability** means the system reports on itself so you can answer new questions from outside. It rests on three signals: metrics, logs and traces.',
      ],
      picture: 'A car: the dashboard gauges are metrics, the trip diary is logs, the GPS track of one journey is a trace.',
      lines: [1],
      scene: scene({
        tone: { user: 'accent' }, tags: { user: 'slow!' },
        edges: [['user', 'gw', 'flow'], ['gw', 'cart', 'flow'], ['gw', 'inv', 'flow'], ['gw', 'pay', 'flow'], ['pay', 'bank', 'flow']],
        show: ['user', 'gw', 'cart', 'inv', 'pay', 'bank'],
      }),
      panel: [
        { label: 'traffic', sub: 'checkouts', value: '400 req/s' },
        { label: 'servers', sub: '5 services', value: 30 },
      ],
    },
    {
      title: 'Metrics: the gauges',
      tag: 'Metrics',
      body: [
        'Each service counts requests and errors and records latencies in a histogram. A collector (`obs`) scrapes those numbers every 15 seconds.',
        '**Metrics** are cheap because they are just numbers, whatever the traffic. The chart shows checkout p99 jump from about 300 ms to 2,100 ms at minute 4.',
      ],
      lines: [4, 7],
      scene: scene({
        tone: { obs: 'accent' }, tags: { obs: 'scrape' },
        edges: [...BASE, ...SHIP], extra: [p99Bars()],
      }),
      panel: [
        { label: 'requests', sub: 'counter', value: '400 /s' },
        { label: 'p99', sub: 'minute 3 → 5', value: '290 → 2100 ms', hot: true },
        { label: 'errors', sub: 'ratio', value: '0.4%' },
      ],
    },
    {
      title: 'Why p99, not the average',
      tag: 'Percentiles',
      body: [
        'The average is 180 ms and looks fine. The median (p50) is 120 ms. But **p99** is 2,100 ms: 1 in 100 checkouts waits over 2 seconds.',
        'A page that makes 10 such calls hits at least one slow one 1 − 0.99¹⁰ ≈ 9.6% of the time. Averages hide the tail; percentiles show it.',
      ],
      lines: [7],
      scene: scene({
        tone: { gw: 'accent' }, tags: { gw: 'p99 2.1 s' },
        extra: [{
          type: 'array', id: 'chart', at: AT, bars: true, barScale: 0.02, cell: 30, gap: 16, title: 'latency ms',
          labels: ['avg', 'p50', 'p99'],
          cells: [{ v: 180 }, { v: 120 }, { v: 2100, tone: 'accent' }],
        }],
      }),
      panel: [
        { label: 'average', sub: 'looks fine', value: '180 ms' },
        { label: 'p50', sub: 'half are faster', value: '120 ms' },
        { label: 'p99', sub: '1 in 100 slower', value: '2100 ms', hot: true },
      ],
    },
    {
      title: 'Logs: what happened',
      tag: 'Logs',
      body: [
        'A **log** line records one event with context: time, service, trace id, status, duration. Filter for slow checkouts and pay keeps saying "bank answered in 1,950 ms".',
        'Logs are rich but costly: 400 req/s × 5 lines × 500 bytes is 1 MB/s, about 86 GB a day.',
      ],
      lines: [9],
      scene: scene({
        tone: { pay: 'accent', obs: 'blush' }, tags: { pay: ['WARN', 'accent'] },
        edges: [...BASE, ...SHIP],
        extra: [{
          type: 'stack', id: 'logs', at: [-300, 300], title: 'log lines', w: 60, d: 40,
          items: ['gw 200 2140ms 7f3', 'inv ok 60ms 7f3', 'pay bank 1950ms 7f3'],
        }],
      }),
      panel: [
        { label: 'lines', sub: '400 req/s × 5', value: '2000 /s' },
        { label: 'volume', sub: '× 500 B', value: '1 MB/s', hot: true },
        { label: 'per day', sub: '× 86,400 s', value: '~86 GB' },
      ],
    },
    {
      title: 'Traces: follow one request',
      tag: 'Traces',
      body: [
        'The gateway gives each request a **trace id** (`7f3`) and passes it in a header on every call it makes. Each service passes it on too.',
        'Each hop records a span: start time and duration, tagged with that id. Gathered together, the spans show one request\'s full path.',
      ],
      lines: [2, 3, 5, 6],
      scene: scene({
        tone: { gw: 'accent', pay: 'blush', bank: 'blush' },
        edges: [['user', 'gw', 'flow'], ['gw', 'cart'], ['gw', 'inv'], ['gw', 'pay', 'flow'], ['pay', 'bank', 'flow']],
        packets: [
          { id: 't1', from: 'gw', to: 'pay', t: 0.5, label: 'trace 7f3' },
          { id: 't2', from: 'pay', to: 'bank', t: 0.5, label: 'trace 7f3' },
        ],
      }),
      panel: [
        { label: 'trace id', sub: 'one per request', value: '7f3', hot: true },
        { label: 'spans', sub: 'gw, cart, inv, pay, bank', value: 5 },
      ],
    },
    {
      title: 'Where the latency went',
      tag: 'Traces',
      body: [
        'Trace `7f3` took 2,140 ms. Cart took 40 ms and inventory 60 ms. Pay took 1,990 ms, and 1,950 ms of that was **waiting on the bank**.',
        'So the fix is not more checkout servers. It is the bank call: a timeout, a faster region, or charging the card in the background.',
      ],
      lines: [5, 6],
      scene: scene({
        tone: { pay: 'blush', bank: 'accent' },
        tags: { gw: '2140', cart: '40', inv: '60', pay: '1990', bank: ['1950', 'accent'] },
        edges: [['user', 'gw'], ['gw', 'cart'], ['gw', 'inv'], ['gw', 'pay', 'flow'], ['pay', 'bank', 'flow']],
        extra: [{
          type: 'array', id: 'chart', at: AT, bars: true, barScale: 0.02, cell: 30, gap: 16, title: 'span ms',
          labels: ['gw', 'cart', 'inv', 'pay', 'bank'],
          cells: [{ v: 2140 }, { v: 40 }, { v: 60 }, { v: 1990, tone: 'blush' }, { v: 1950, tone: 'accent' }],
        }],
      }),
      panel: [
        { label: 'total', sub: 'gw span', value: '2140 ms' },
        { label: 'cart + inv', sub: '40 + 60', value: '100 ms' },
        { label: 'bank', sub: 'inside pay', value: '1950 ms', hot: true },
      ],
    },
    {
      title: 'Alert on what users feel',
      tag: 'Alerting',
      body: [
        'Page a human on symptoms, not causes: **p99 over 1,000 ms for 5 minutes**, or errors over 1% for 5 minutes. "CPU at 80%" may hurt nobody.',
        'The 5-minute window stops one slow blip from waking anyone. Here p99 stayed above 1,000 ms from minute 4 to 8, so the alert fires.',
      ],
      lines: [10, 11],
      scene: scene({
        tone: { obs: 'accent' }, tags: { obs: ['ALERT', 'accent'] },
        edges: [...BASE, ...SHIP],
        extra: [p99Bars({ from: 3, to: 7, label: '5 min > 1000 ms', tone: 'accent' })],
      }),
      panel: [
        { label: 'p99 rule', sub: 'for 5 min', value: '> 1000 ms', hot: true },
        { label: 'error rule', sub: 'for 5 min', value: '> 1%' },
        { label: 'now', sub: 'p99 / errors', value: '2100 ms / 0.4%' },
      ],
    },
    {
      title: 'Three signals together',
      tag: 'Result',
      body: [
        'Metrics told us **that** checkout was slow, the trace told us **where** (the bank call), and logs told us **why**.',
        'Keep cost in check by sampling traces: keeping 1% of 400 req/s is 4 traces a second, plus every slow or failed one. Metrics stay small; logs are the biggest bill.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      scene: scene({
        tone: { obs: 'mint', bank: 'accent' }, tags: { obs: '3 signals', bank: 'culprit' },
        edges: [...BASE, ...SHIP],
      }),
      panel: [
        { label: 'metrics', sub: 'that', value: 'p99 2.1 s' },
        { label: 'traces', sub: 'where · 1% sampled', value: '4 /s', hot: true },
        { label: 'logs', sub: 'why', value: '~86 GB/day' },
      ],
    },
  ],
}
