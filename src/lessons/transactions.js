// Transactions & isolation: one bank transfer, a crash, two anomalies, and the two cures (locks, MVCC).
const N = {
  t1: { id: 't1', x: -270, y: -60, label: 'T1', size: 44 },
  t2: { id: 't2', x: -270, y: 140, label: 'T2', size: 44 },
  a: { id: 'a', x: 60, y: -60, label: 'A:500', size: 56, h: 28 },
  b: { id: 'b', x: 60, y: 140, label: 'B:200', size: 56, h: 28 },
  log: { id: 'log', x: 250, y: 40, label: 'log', size: 44, h: 22 },
  old: { id: 'old', x: 250, y: 20, label: 'A:400', size: 50, h: 22 },
}

// Edges are only drawn when listed: `links` (plain), `flow` (animated accent), `cut` (dashed).
// labels: override block text (balances change); tags: text or [text, tone].
const scene = ({ show = ['t1', 't2', 'a', 'b'], labels = {}, tones = {}, tags = {}, links = [], flow = [], cut = [], packets = [], extra = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => {
    const [tag, tagTone] = Array.isArray(tags[k]) ? tags[k] : [tags[k]]
    return { ...N[k], label: labels[k] ?? N[k].label, tone: tones[k] || 'stone', tag, tagTone }
  }),
  edges: [
    ...links.map(([a, b]) => ({ from: a, to: b })),
    ...flow.map(([a, b]) => ({ from: a, to: b, tone: 'accent', flow: true })),
    ...cut.map(([a, b]) => ({ from: a, to: b, tone: 'ghost' })),
  ],
  packets,
}, ...extra]

export default {
  panelTitle: 'Balances',
  code: [
    'transfer(from, to, amt):',
    '    BEGIN',
    '    a ← read from.balance  // FOR UPDATE: lock row',
    '    if a < amt: ROLLBACK; return',
    '    write from.balance ← a − amt',
    '    write to.balance ← to.balance + amt',
    '    COMMIT        // both writes appear at once',
    'crash before COMMIT → undo log restores rows',
    'isolation level: what others see meanwhile',
  ],
  steps: [
    {
      title: 'Two writes, one action',
      tag: 'Concept',
      body: [
        'Alice (row `A`, 500) sends 100 to Bob (row `B`, 200). That is **two** writes: take 100 from A, add 100 to B.',
        'The bank\'s total is 700 and must stay 700. If only one write happens, money appears or vanishes.',
      ],
      picture: 'Handing over cash: it only counts once one hand lets go and the other has hold of it.',
      lines: [1],
      scene: scene({ show: ['t1', 'a', 'b'], tones: { t1: 'accent' }, tags: { t1: ['100 A→B', 'accent'] }, links: [['t1', 'a'], ['t1', 'b']] }),
      panel: [
        { label: 'A', sub: 'Alice', value: 500 },
        { label: 'B', sub: 'Bob', value: 200 },
        { label: 'total', sub: 'must stay', value: 700, hot: true },
      ],
    },
    {
      title: 'Crash in the middle',
      tag: 'Problem',
      body: [
        'Without a transaction, the server writes `A = 400`, then crashes before it touches B.',
        'After restart A says 400, B still says 200. The total is **600**: 100 has vanished.',
      ],
      lines: [5],
      scene: scene({
        show: ['t1', 'a', 'b'], labels: { a: 'A:400' }, tones: { t1: 'dark', a: 'accent' },
        tags: { t1: 'crash', a: ['−100', 'accent'], b: 'never ran' },
        flow: [['t1', 'a']], cut: [['t1', 'b']],
      }),
      panel: [
        { label: 'A', sub: 'written', value: 400 },
        { label: 'B', sub: 'not written', value: 200 },
        { label: 'total', sub: 'should be 700', value: 600, hot: true },
      ],
    },
    {
      title: 'All or nothing',
      tag: 'Atomicity',
      body: [
        'Inside `BEGIN … COMMIT`, the database first records the old value `A = 500` in its **undo log**, then changes A.',
        'On restart it finds a transaction with no COMMIT and rolls it back: A is 500 again. **Atomic** means all of it happens, or none of it.',
      ],
      lines: [2, 8],
      scene: scene({
        show: ['t1', 'a', 'b', 'log'], tones: { t1: 'dark', log: 'accent', a: 'mint' },
        tags: { t1: 'crash', log: ['A was 500', 'accent'], a: 'restored' },
        flow: [['log', 'a']], cut: [['t1', 'a'], ['t1', 'b']],
        packets: [{ id: 'u', from: 'log', to: 'a', t: 0.5, label: 'undo', tone: 'mint' }],
      }),
      panel: [
        { label: 'A', sub: 'rolled back', value: 500, hot: true },
        { label: 'B', sub: 'untouched', value: 200 },
        { label: 'total', sub: '', value: 700 },
      ],
    },
    {
      title: 'Commit: ACID',
      tag: 'ACID',
      body: [
        'The retry runs both writes, then `COMMIT`. The commit record is flushed to the log on disk, so a crash a moment later cannot undo it.',
        'That is **ACID**: Atomic (both or neither), Consistent (total still 700), Isolated (others never see half), Durable (survives a crash).',
      ],
      lines: [2, 5, 6, 7],
      scene: scene({
        show: ['t1', 'a', 'b', 'log'], labels: { a: 'A:400', b: 'B:300' }, tones: { t1: 'mint', a: 'accent', b: 'accent', log: 'blush' },
        tags: { t1: 'COMMIT', log: 'on disk' }, flow: [['t1', 'a'], ['t1', 'b']], links: [['b', 'log']],
        packets: [{ id: 'w1', from: 't1', to: 'a', t: 0.6, label: '−100' }, { id: 'w2', from: 't1', to: 'b', t: 0.6, label: '+100' }],
      }),
      panel: [
        { label: 'A', sub: 'committed', value: 400 },
        { label: 'B', sub: 'committed', value: 300 },
        { label: 'total', sub: 'consistent', value: 700, hot: true },
      ],
    },
    {
      title: 'Dirty read',
      tag: 'Anomaly',
      body: [
        'Now two transactions overlap. T1 starts another 100 transfer and has written `A = 300`, not yet committed. T2 is an audit report adding up all balances.',
        'With no isolation T2 reads the uncommitted 300 plus B\'s 300 and reports **600**. Reading data that is not committed yet is a **dirty read**.',
      ],
      lines: [9],
      scene: scene({
        labels: { a: 'A:300', b: 'B:300' }, tones: { t1: 'accent', t2: 'blush', a: 'accent' },
        tags: { t1: ['writing', 'accent'], t2: 'sum = 600', a: ['uncommitted', 'accent'] },
        flow: [['t1', 'a'], ['a', 't2']], links: [['b', 't2']],
        packets: [{ id: 'r', from: 'a', to: 't2', t: 0.55, label: '300', tone: 'dark' }],
      }),
      panel: [
        { label: 'A', sub: 'T1, uncommitted', value: 300 },
        { label: 'B', sub: 'committed', value: 300 },
        { label: 'T2 sees', sub: 'real total 700', value: 600, hot: true },
      ],
    },
    {
      title: 'Lost update',
      tag: 'Anomaly',
      body: [
        'Back at A = 400. T1 (transfer out 100) and T2 (card payment of 50) both read **400** at the same moment.',
        'T1 writes 300, then T2 writes 350 on top. A ends at **350**, but should be 250: T1\'s change was silently overwritten. That is a **lost update**.',
      ],
      lines: [3, 5],
      scene: scene({
        labels: { a: 'A:350', b: 'B:400' }, tones: { t1: 'blush', t2: 'accent', a: 'accent' },
        tags: { t1: 'wrote 300', t2: ['wrote 350', 'accent'], a: ['should be 250', 'accent'] },
        flow: [['t1', 'a'], ['t2', 'a']], links: [['t1', 'b']],
        packets: [{ id: 'w1', from: 't1', to: 'a', t: 0.55, label: '300', tone: 'dark' }, { id: 'r', from: 't2', to: 'a', t: 0.55, label: '350' }],
      }),
      panel: [
        { label: 'both read', sub: 'A', value: 400 },
        { label: 'A', sub: 'last write wins', value: 350, hot: true },
        { label: 'expected', sub: '400 − 100 − 50', value: 250 },
      ],
    },
    {
      title: 'Fix 1: lock the row',
      tag: 'Locks',
      body: [
        'T1 reads A with `FOR UPDATE`, which takes a **row lock**. When T2 tries to read A for its own update, it has to wait.',
        'T1 writes 300 and commits, releasing the lock. T2 then reads 300 and writes **250**. Correct, at the cost of T2 waiting.',
      ],
      lines: [3, 7],
      scene: scene({
        labels: { a: 'A:250', b: 'B:400' }, tones: { t1: 'mint', t2: 'accent', a: 'mint' },
        tags: { t1: 'done', t2: ['waited', 'accent'], a: 'lock: T1 → T2' },
        flow: [['t2', 'a']], links: [['t1', 'a'], ['t1', 'b']],
        packets: [{ id: 'r', from: 't2', to: 'a', t: 0.55, label: '−50' }],
      }),
      panel: [
        { label: 'T1', sub: 'holds lock, commits', value: 300 },
        { label: 'T2', sub: 'waits, then', value: 250, hot: true },
        { label: 'total', sub: '250 + 400 + 50 paid', value: 700 },
      ],
    },
    {
      title: 'Fix 2: keep versions',
      tag: 'MVCC',
      body: [
        'Locks make readers wait for writers. **MVCC** (multi-version concurrency control) keeps the old row version instead. Rewind to A = 400, B = 300.',
        'While T1 writes a new `A = 300`, T2\'s audit reads the last committed version, `A = 400`, from its snapshot. It never waits and sums to **700**. Two writers on the same row still take turns.',
      ],
      lines: [9],
      scene: scene({
        show: ['t1', 't2', 'a', 'b', 'old'], labels: { a: 'A:300', b: 'B:300' }, tones: { t1: 'accent', a: 'accent', old: 'blush', t2: 'mint' },
        tags: { a: ['v2 (T1)', 'accent'], old: 'v1 committed', t2: 'sum = 700' },
        flow: [['t1', 'a'], ['old', 't2']], links: [['a', 'old'], ['b', 't2']],
        packets: [{ id: 'r', from: 'old', to: 't2', t: 0.55, label: '400', tone: 'mint' }],
      }),
      panel: [
        { label: 'A v2', sub: 'T1, uncommitted', value: 300 },
        { label: 'A v1', sub: 'T2 reads this', value: 400, hot: true },
        { label: 'T2 total', sub: '400 + 300', value: 700 },
      ],
    },
    {
      title: 'Pick an isolation level',
      tag: 'Result',
      body: [
        'Databases let you choose how much isolation to pay for. Each level blocks more anomalies, and costs more waiting or retries.',
        'Postgres defaults to **read committed** (no dirty reads, but lost updates are still possible, so use `FOR UPDATE` or `SET balance = balance − 50`). Serializable behaves as if transactions ran one at a time.',
      ],
      lines: [3, 9],
      scene: scene({
        show: ['a', 'b'], labels: { a: 'A:250', b: 'B:400' },
        extra: [{
          type: 'stack', id: 'lv', at: [-330, 10], w: 90, d: 60, topHot: false,
          items: [
            { label: 'read uncommitted' },
            { label: 'read committed', tone: 'accent', tagTone: 'accent' },
            { label: 'repeatable read' },
            { label: 'serializable', tone: 'dark' },
          ],
        }],
      }),
      panel: [
        { label: 'read uncommitted', sub: 'dirty reads', value: 'allowed' },
        { label: 'read committed', sub: 'Postgres default', value: 'no dirty', hot: true },
        { label: 'repeatable read', sub: 'MySQL default', value: 'stable rows' },
        { label: 'serializable', sub: 'one at a time', value: 'no anomalies' },
      ],
    },
  ],
}
