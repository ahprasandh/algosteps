// Timeouts & retries: browser → shop → pay → bank. The bank gets slow; we add timeouts, backoff, a breaker.
const N = {
  user: { id: 'user', x: -300, y: 30, label: 'user', size: 40 },
  shop: { id: 'shop', x: -150, y: 30, label: 'shop', size: 48, h: 24 },
  pay: { id: 'pay', x: 10, y: 30, label: 'pay', size: 48, h: 24 },
  bank: { id: 'bank', x: 170, y: 30, label: 'bank', size: 52, h: 30 },
}
const BASE = [['user', 'shop'], ['shop', 'pay'], ['pay', 'bank']]

// One graph layer. edges: [a, b, mode] with mode 'flow' | 'back' | a tone. tags: text or [text, tone].
const scene = ({ tone = {}, tags = {}, edges = BASE, packets = [], extra = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: Object.keys(N).map((k) => {
    const t = Array.isArray(tags[k]) ? tags[k] : [tags[k]]
    return { ...N[k], tone: tone[k] || 'stone', tag: t[0], tagTone: t[1] }
  }),
  edges: edges.map(([a, b, m]) => ({
    from: a, to: b, tone: m === 'flow' || m === 'back' ? 'accent' : m,
    flow: m === 'flow' ? true : m === 'back' ? 'back' : undefined,
  })),
  packets,
}, ...extra]

// Retries per 25 ms slot after 1,000 calls fail together.
const SLOTS = ['0', '25', '50', '75', '100']
const bars = (id, at, title, vals, hotTone) => ({
  type: 'array', id, at, title, bars: true, barScale: 0.06, cell: 30, gap: 6, labels: SLOTS,
  cells: vals.map((v) => ({ v, tone: v ? hotTone : 'stone' })),
})
// Circuit breaker state machine: closed → open → half-open.
const breaker = (i) => ({
  type: 'array', id: 'cb', at: [-170, 200], title: 'breaker', cell: 34, gap: 8, index: false,
  cells: ['C', 'O', 'H'].map((v, k) => ({ v, tone: k === i ? (i === 1 ? 'dark' : 'accent') : 'stone' })),
  pointers: [{ i, label: ['closed', 'open', 'half-open'][i], tone: 'accent' }],
})

export default {
  panelTitle: 'shop → pay call',
  code: [
    'callPay(req, deadline):',
    '    if breaker is open and now < reopenAt:',
    '        return fail fast                   // no call at all',
    '    for attempt in 0, 1, 2:',
    '        limit ← min(800 ms, deadline − now)',
    '        r ← pay.send(req, timeout: limit)  // same idempotency key',
    '        if r ok: breaker.success(); return r',
    '        breaker.failure()',
    '        wait random(0, 100 ms × 2^attempt)  // backoff + jitter',
    '    return error',
  ],
  steps: [
    {
      title: 'A call that never returns',
      tag: 'Concept',
      body: [
        'At checkout, `shop` calls `pay`, and `pay` calls the bank. Today the bank accepts connections but never answers.',
        'Each stuck call holds one of shop\'s 200 worker threads. At 50 checkouts a second, all 200 are stuck after **4 seconds**, and shop stops serving even pages that never touch payments.',
      ],
      picture: 'Being put on hold forever: you cannot help the next customer while the phone is at your ear.',
      lines: [1],
      scene: scene({
        tone: { bank: 'dark', shop: 'accent' }, tags: { bank: 'silent', shop: ['200 stuck', 'accent'] },
        edges: [['user', 'shop', 'flow'], ['shop', 'pay', 'flow'], ['pay', 'bank', 'flow']],
        packets: [{ id: 'q', from: 'pay', to: 'bank', t: 0.45, label: 'waiting…' }],
      }),
      panel: [
        { label: 'threads', sub: 'shop worker pool', value: 200 },
        { label: 'arrivals', sub: 'checkouts', value: '50 / s' },
        { label: 'pool gone', sub: '200 ÷ 50', value: '4 s', hot: true },
      ],
    },
    {
      title: 'Always set a timeout',
      tag: 'Timeout',
      body: [
        'A **timeout** caps how long you wait. Shop gives pay at most 800 ms. Normal payments take about 150 ms, so 800 ms is generous but bounded.',
        'When it fires, shop frees the thread and shows "payment pending, try again" instead of hanging.',
      ],
      lines: [5, 6],
      scene: scene({
        tone: { shop: 'accent', bank: 'dark' }, tags: { shop: '800 ms max', bank: 'silent' },
        edges: [['user', 'shop'], ['shop', 'pay', 'back'], ['pay', 'bank', 'dim']],
        packets: [{ id: 'q', from: 'pay', to: 'shop', t: 0.5, label: 'timeout', tone: 'dark' }],
      }),
      panel: [
        { label: 'normal call', sub: 'p99', value: '150 ms' },
        { label: 'timeout', sub: 'shop → pay', value: '800 ms', hot: true },
        { label: 'thread held', sub: 'worst case', value: '≤ 800 ms' },
      ],
    },
    {
      title: 'Share one time budget',
      tag: 'Budget',
      body: [
        'The user will wait about 2,000 ms in total. That **deadline** travels with the request, and each hop gets less than the one above it: shop → pay 800 ms, pay → bank 600 ms.',
        'If inner timeouts were longer than outer ones, the caller would give up while the callee kept working on an answer nobody reads.',
      ],
      lines: [1, 5],
      scene: scene({
        tone: { user: 'blush', shop: 'blush', pay: 'accent' }, tags: { user: '2000 ms', shop: '800', pay: '600' },
        edges: [['user', 'shop', 'flow'], ['shop', 'pay', 'flow'], ['pay', 'bank', 'flow']],
        packets: [{ id: 'q', from: 'pay', to: 'bank', t: 0.5, label: 'deadline' }],
      }),
      panel: [
        { label: 'user deadline', sub: 'whole checkout', value: '2000 ms', hot: true },
        { label: 'shop → pay', sub: 'per attempt', value: '800 ms' },
        { label: 'pay → bank', sub: 'per attempt', value: '600 ms' },
      ],
    },
    {
      title: 'Retry, but back off',
      tag: 'Backoff',
      body: [
        'Many failures are brief: a restart, a dropped packet. So shop retries up to 3 attempts, waiting 100 ms, then 200 ms: **exponential backoff**.',
        'The budget still rules: 800 + 100 + 800 + 200 = 1,900 ms used, so attempt 3 gets only the last 100 ms. Retrying a payment is only safe because each attempt carries the same idempotency key.',
      ],
      lines: [4, 5, 9],
      scene: scene({
        tone: { shop: 'accent' }, tags: { shop: 'try 3' },
        edges: [['user', 'shop'], ['shop', 'pay', 'flow'], ['pay', 'bank']],
        packets: [{ id: 'q', from: 'shop', to: 'pay', t: 0.45, label: '100 ms left' }],
      }),
      panel: [
        { label: 'try 1', sub: 'timed out', value: '800 ms' },
        { label: 'wait, try 2', sub: '100 + 800', value: '1700 ms' },
        { label: 'wait, try 3', sub: '200 + rest of budget', value: '100 ms', hot: true },
      ],
    },
    {
      title: 'Add jitter',
      tag: 'Jitter',
      body: [
        'The bank blips and 1,000 calls fail at the same moment. With a fixed 100 ms wait, all 1,000 retry at exactly 100 ms and hit it together again.',
        '**Jitter** picks a random wait between 0 and 100 ms instead. The same 1,000 retries arrive about 250 per 25 ms slot: a ramp, not a wall.',
      ],
      lines: [9],
      scene: scene({
        tone: { bank: 'blush' },
        edges: [['user', 'shop'], ['shop', 'pay'], ['pay', 'bank', 'flow']],
        extra: [
          bars('nojit', [-300, 180], 'fixed wait', [0, 0, 0, 0, 1000], 'dark'),
          bars('jit', [-40, 180], 'with jitter', [250, 250, 250, 250, 0], 'mint'),
        ],
      }),
      panel: [
        { label: 'fixed wait', sub: 'retries at 100 ms', value: '1000 at once', hot: true },
        { label: 'jitter', sub: 'per 25 ms slot', value: '~250' },
      ],
    },
    {
      title: 'Retry storms',
      tag: 'Failure',
      body: [
        'Now every layer retries 3 times: the browser, shop and pay. One click becomes 3 calls to shop, 9 to pay and **27 to the bank**, just when the bank is weakest.',
        'Retry at one layer only (here, shop), and cap retries to about 10% of normal traffic with a **retry budget**.',
      ],
      lines: [4],
      scene: scene({
        tone: { shop: 'blush', pay: 'accent', bank: 'dark' },
        tags: { shop: '×3', pay: '×9', bank: ['×27', 'accent'] },
        edges: [['user', 'shop', 'flow'], ['shop', 'pay', 'flow'], ['pay', 'bank', 'flow']],
        packets: [
          { id: 'q', from: 'shop', to: 'pay', t: 0.5 },
          { id: 'q2', from: 'pay', to: 'bank', t: 0.35 },
          { id: 'q3', from: 'pay', to: 'bank', t: 0.65 },
        ],
      }),
      panel: [
        { label: 'shop sees', sub: '3 tries', value: 3 },
        { label: 'pay sees', sub: '3 × 3', value: 9 },
        { label: 'bank sees', sub: '3 × 3 × 3', value: 27, hot: true },
      ],
    },
    {
      title: 'Trip the breaker',
      tag: 'Circuit breaker',
      body: [
        'Pay keeps a **circuit breaker** around the bank. It is normally closed: calls go through. When 50% of the last 20 calls fail, it opens.',
        'While open, pay fails instantly for 30 seconds without calling the bank. Users get a fast error, threads stay free, and the bank gets room to recover.',
      ],
      lines: [2, 3, 8],
      scene: scene({
        tone: { pay: 'accent', bank: 'dark' }, tags: { pay: ['fail fast', 'accent'], bank: 'resting' },
        edges: [['user', 'shop'], ['shop', 'pay', 'back'], ['pay', 'bank', 'ghost']],
        packets: [{ id: 'q', from: 'pay', to: 'shop', t: 0.5, label: '1 ms error', tone: 'dark' }],
        extra: [breaker(1)],
      }),
      panel: [
        { label: 'failures', sub: 'last 20 calls', value: '10 / 20', hot: true },
        { label: 'state', sub: '≥ 50% failed', value: 'open' },
        { label: 'stays open', sub: 'then test', value: '30 s' },
      ],
    },
    {
      title: 'Test, then close',
      tag: 'Circuit breaker',
      body: [
        'After 30 seconds the breaker goes **half-open** and lets a single trial call through.',
        'It succeeds in 140 ms, so the breaker closes and traffic flows again. Had it failed, the breaker would reopen for another 30 seconds.',
      ],
      lines: [6, 7],
      scene: scene({
        tone: { pay: 'accent', bank: 'mint' }, tags: { bank: '140 ms' },
        edges: [['user', 'shop'], ['shop', 'pay'], ['pay', 'bank', 'flow']],
        packets: [{ id: 'q', from: 'pay', to: 'bank', t: 0.6, label: 'trial', tone: 'mint' }],
        extra: [breaker(2)],
      }),
      panel: [
        { label: 'waited', sub: 'while open', value: '30 s' },
        { label: 'trial call', sub: 'one request', value: 'ok', hot: true },
        { label: 'next state', sub: '', value: 'closed' },
      ],
    },
    {
      title: 'Fail fast, recover calmly',
      tag: 'Result',
      body: [
        'Timeouts bound how long a thread waits (800 ms here), and a shared deadline keeps the whole call under 2 s. Backoff with jitter spreads retries out; retrying at one layer stops 27× storms.',
        'The breaker turns a dead dependency into a 1 ms error until it is healthy again. Each piece is a few lines of code and O(1) state per dependency.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      scene: scene({
        tone: { user: 'mint', bank: 'mint' }, tags: { shop: '≤ 2 s', pay: 'closed' },
        edges: [['user', 'shop', 'flow'], ['shop', 'pay', 'flow'], ['pay', 'bank', 'flow']],
        extra: [breaker(0)],
      }),
      panel: [
        { label: 'worst wait', sub: 'user deadline', value: '2 s', hot: true },
        { label: 'bank calls', sub: 'per click, worst', value: '3 (not 27)' },
        { label: 'dead bank', sub: 'error time', value: '~1 ms' },
      ],
    },
  ],
}
