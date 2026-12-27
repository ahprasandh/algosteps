// Replication: one leader takes writes and streams its change log to two followers.
// Scenario: a shop database with 600 writes/s and 9,000 reads/s.
const N = {
  app: { id: 'app', x: -240, y: 0, label: 'app', size: 48, h: 24 },
  L: { id: 'L', x: 0, y: 0, label: 'leader', size: 58, h: 32 },
  f1: { id: 'f1', x: 230, y: -170, label: 'f1', size: 50, h: 30 },
  f2: { id: 'f2', x: 230, y: 170, label: 'f2', size: 50, h: 30 },
}
const BASE = [['app', 'L'], ['L', 'f1'], ['L', 'f2']]

// One graph layer. `edges` lists the links drawn this step; `flow` pairs animate in their direction.
const scene = ({ show = Object.keys(N), edges = BASE, hot = [], dim = [], dark = [], mint = [], tags = {}, flow = [], ghost = [], labels = {}, packets = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({
    ...N[k],
    label: labels[k] ?? N[k].label,
    tone: hot.includes(k) ? 'accent' : dark.includes(k) ? 'dark' : mint.includes(k) ? 'mint' : dim.includes(k) ? 'dim' : 'stone',
    tag: tags[k],
    tagTone: hot.includes(k) ? 'accent' : 'dark',
  })),
  edges: edges.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    const g = ghost.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    return { from: a, to: b, tone: f ? 'accent' : g ? 'ghost' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}]

const READS = [['app', 'L'], ['L', 'f1'], ['L', 'f2'], ['app', 'f1'], ['app', 'f2']]

export default {
  panelTitle: 'Shop database',
  code: [
    'write(sql):',
    '    leader.apply(sql); leader.log.append(sql)',
    '    for f in followers:',
    '        if f.sync: wait for f.ack       // sync',
    '        else: ship it in the background  // async',
    'read(query):',
    '    if user wrote < 5 s ago: ask leader',
    '    else: ask any follower',
    'on leader failure:',
    '    promote the most up-to-date follower',
    '    repoint app + other followers to it',
  ],
  steps: [
    {
      title: 'One database, one risk',
      tag: 'Concept',
      body: [
        'Our shop runs on a single database: **600 writes/s** and **9,000 reads/s**. If that one machine dies, the shop is down, and if its disk dies, the data may be gone too.',
        '**Replication** keeps full copies of the same data on several machines.',
      ],
      picture: 'A teacher writes on the board and two students copy it into their notebooks.',
      lines: [1],
      scene: scene({ show: ['app', 'L'], hot: ['L'], tags: { L: '1 copy' }, flow: [['app', 'L']] }),
      panel: [
        { label: 'writes', sub: 'orders, carts', value: '600/s' },
        { label: 'reads', sub: 'product pages', value: '9,000/s' },
        { label: 'copies', sub: 'of the data', value: 1, hot: true },
      ],
    },
    {
      title: 'Leader and followers',
      tag: 'Setup',
      body: [
        'We add two **followers**, `f1` and `f2`. The original machine becomes the **leader**.',
        'Every change the leader makes is appended to its change log. Followers read that log and replay it in the same order, so they end up with the same rows.',
      ],
      lines: [2],
      scene: scene({ hot: ['L'], tags: { L: 'log', f1: 'replay', f2: 'replay' }, flow: [['L', 'f1'], ['L', 'f2']] }),
      panel: [
        { label: 'copies', sub: 'leader + 2 followers', value: 3, hot: true },
        { label: 'log', sub: 'ordered list of changes', value: 'append' },
      ],
    },
    {
      title: 'Writes go to the leader',
      tag: 'Writes',
      body: [
        'All **600 writes/s** go to the leader only. One place decides the order of changes, so the copies never disagree about what happened first.',
        'The leader then forwards each change down the log to `f1` and `f2`.',
      ],
      lines: [1, 2, 3],
      scene: scene({ hot: ['L'], flow: [['app', 'L'], ['L', 'f1'], ['L', 'f2']], packets: [{ id: 'w', from: 'app', to: 'L', t: 0.55, label: 'UPDATE' }] }),
      panel: [
        { label: 'leader', sub: 'all writes', value: '600/s', hot: true },
        { label: 'f1, f2', sub: 'replayed writes', value: '600/s' },
      ],
    },
    {
      title: 'Reads spread out',
      tag: 'Read replicas',
      body: [
        'Reads can go to any copy. Spreading **9,000 reads/s** over three machines leaves about **3,000 reads/s** each.',
        'Need more read capacity? Add another follower. These are often called **read replicas**. Writes do not get cheaper, though: every copy still replays all 600 writes/s.',
      ],
      lines: [6, 8],
      scene: scene({ edges: READS, mint: ['f1', 'f2'], tags: { L: '3,000/s', f1: '3,000/s', f2: '3,000/s' }, flow: [['app', 'L'], ['app', 'f1'], ['app', 'f2']] }),
      panel: [
        { label: 'reads', sub: 'total', value: '9,000/s' },
        { label: 'per copy', sub: '9,000 ÷ 3', value: '3,000/s', hot: true },
        { label: 'writes', sub: 'still on every copy', value: '600/s' },
      ],
    },
    {
      title: 'Sync or async?',
      tag: 'Trade-off',
      body: [
        'With **synchronous** replication the leader waits for a follower to confirm before telling the app "saved". `f1` sits in the same data centre, 1 ms away, so a write takes 2 + 1 = **3 ms**.',
        '`f2` is in another region, 80 ms away. Waiting for it would make every write **82 ms**, so it is **asynchronous**: the leader replies at once and ships the change in the background.',
      ],
      lines: [3, 4, 5],
      scene: scene({ hot: ['f1'], tags: { f1: 'sync 1 ms', f2: 'async 80 ms' }, flow: [['L', 'f1']], ghost: [['L', 'f2']], packets: [{ id: 'ack', from: 'f1', to: 'L', t: 0.45, tone: 'mint', label: 'ack' }] }),
      panel: [
        { label: 'leader', sub: 'local commit', value: '2 ms' },
        { label: 'with f1 sync', sub: '2 + 1', value: '3 ms', hot: true },
        { label: 'if f2 were sync', sub: '2 + 80', value: '82 ms' },
      ],
    },
    {
      title: 'Replication lag',
      tag: 'Lag',
      body: [
        'During a sale `f2` falls **2 s** behind. Maya renames herself to "Mo" (version v2), then reloads her profile 0.3 s later. The read lands on `f2`, which still has v1: her change seems lost.',
        'A common fix is **read-your-writes**: for a few seconds after you write, your reads go to the leader.',
      ],
      lines: [6, 7, 8],
      scene: scene({ edges: READS, hot: ['f2'], tags: { L: 'v2', f1: 'v2', f2: 'v1 · 2 s behind' }, flow: [['app', 'f2']], ghost: [['L', 'f2']], packets: [{ id: 'r', from: 'f2', to: 'app', t: 0.4, tone: 'dark', label: 'old name' }] }),
      panel: [
        { label: 'f2 lag', sub: 'during the sale', value: '2 s', hot: true },
        { label: 'Maya reads after', sub: 'her write', value: '0.3 s' },
        { label: 'fix', sub: 'leader for 5 s', value: 'RYW' },
      ],
    },
    {
      title: 'The leader dies',
      tag: 'Failure',
      body: [
        'The leader\'s power supply fails. Writes stop at once; reads still work from `f1` and `f2`.',
        'A monitor notices after **10 s** of missed heartbeats. Something must take over writes.',
      ],
      lines: [9],
      scene: scene({ edges: READS, dark: ['L'], tags: { L: 'down' }, ghost: [['app', 'L'], ['L', 'f1'], ['L', 'f2']], flow: [['app', 'f1'], ['app', 'f2']], packets: [{ id: 'w', from: 'app', to: 'L', t: 0.4, tone: 'dark', label: 'write fails' }] }),
      panel: [
        { label: 'writes', sub: 'nowhere to go', value: '0/s', hot: true },
        { label: 'reads', sub: 'from followers', value: 'ok' },
        { label: 'detected after', sub: 'missed heartbeats', value: '10 s' },
      ],
    },
    {
      title: 'Failover',
      tag: 'Failover',
      body: [
        '**Failover** promotes a follower to leader. Pick `f1`: it was synchronous, so it has every write the app was told succeeded.',
        'Promoting `f2` instead would lose its 2 s of lag: 2 × 600 = **1,200 writes**. `f2` now follows `f1`, and the app sends writes to `f1`.',
      ],
      lines: [10, 11],
      scene: scene({
        edges: [['app', 'L'], ['L', 'f1'], ['L', 'f2'], ['app', 'f1'], ['f1', 'f2']],
        dark: ['L'], hot: ['f1'], labels: { f1: 'leader' }, tags: { L: 'down', f1: 'promoted' },
        ghost: [['app', 'L'], ['L', 'f1'], ['L', 'f2']], flow: [['app', 'f1'], ['f1', 'f2']],
        packets: [{ id: 'w', from: 'app', to: 'f1', t: 0.3, tone: 'mint', label: 'UPDATE' }],
      }),
      panel: [
        { label: 'new leader', sub: 'synced follower', value: 'f1', hot: true },
        { label: 'lost if f2', sub: '2 s × 600/s', value: '1,200' },
        { label: 'write outage', sub: 'detect + promote', value: '~15 s' },
      ],
    },
    {
      title: 'What replication buys',
      tag: 'Result',
      body: [
        'Replication gives **availability** (a copy can take over) and **read scale** (9,000 reads/s split three ways). It does not scale writes: every copy still applies all 600/s.',
        'With a fresh follower `f3` in place of the dead machine, reads split three ways again. The price: async followers can be stale, and failover can lose writes or take seconds. When writes outgrow one leader, the next step is sharding.',
      ],
      lines: [1, 6, 9],
      scene: scene({
        edges: [['app', 'f1'], ['f1', 'f2'], ['f1', 'L'], ['app', 'f2'], ['app', 'L']],
        labels: { f1: 'leader', L: 'f3' }, hot: ['f1'], mint: ['L'], tags: { f1: '600 w/s', f2: '3,000 r/s'},
        flow: [['app', 'f1'], ['f1', 'f2'], ['f1', 'L']],
      }),
      panel: [
        { label: 'reads', sub: 'scale with copies', value: '✓', hot: true },
        { label: 'writes', sub: 'one leader limit', value: '✗' },
        { label: 'stale reads', sub: 'async followers', value: 'possible' },
      ],
    },
  ],
}
