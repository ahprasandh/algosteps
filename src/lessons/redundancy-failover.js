// Redundancy & failover: a small payments API goes from one of everything to two zones.
const N = {
  users: { id: 'users', x: -330, y: 40, label: 'users', size: 46 },
  lb: { id: 'lb', x: -140, y: 40, label: 'LB', size: 44 },
  app1: { id: 'app1', x: 50, y: -60, label: 'app1', size: 46, h: 24 },
  app2: { id: 'app2', x: 50, y: 140, label: 'app2', size: 46, h: 24 },
  db1: { id: 'db1', x: 260, y: -60, label: 'db1', size: 50, h: 30 },
  db2: { id: 'db2', x: 260, y: 140, label: 'db2', size: 50, h: 30 },
}
const ONE = [['users', 'lb'], ['lb', 'app1'], ['app1', 'db1']]
const PRE = [['users', 'lb'], ['lb', 'app1'], ['lb', 'app2'], ['app1', 'db1'], ['app2', 'db1'], ['db1', 'db2']]
const POST = [['users', 'lb'], ['lb', 'app1'], ['lb', 'app2'], ['app1', 'db2'], ['app2', 'db2'], ['db1', 'db2']]
const ALL = Object.keys(N)

const zones = [
  { type: 'text', id: 'zA', at: [150, -150], text: 'zone A', cls: 'ftitle' },
  { type: 'text', id: 'zB', at: [150, 235], text: 'zone B', cls: 'ftitle' },
]

const scene = ({ show = ALL, edges = PRE, hot = [], dim = [], dark = [], mint = [], blush = [], tags = {}, tagTones = {}, flow = [], edgeTones = {}, packets = [], extra = [] } = {}) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({
    ...N[k],
    tone: hot.includes(k) ? 'accent' : dark.includes(k) ? 'dark' : mint.includes(k) ? 'mint' : blush.includes(k) ? 'blush' : dim.includes(k) ? 'dim' : 'stone',
    tag: tags[k], tagTone: tagTones[k],
  })),
  edges: edges.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    const t = edgeTones[`${a}-${b}`]
    return { from: a, to: b, tone: f ? 'accent' : t ?? (dark.includes(a) || dark.includes(b) ? 'ghost' : undefined), flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}, ...extra]

export default {
  panelTitle: 'Payments API',
  code: [
    'every 5 s: LB → GET /health on each app',
    '    3 misses in a row → stop sending it traffic',
    'every 1 s: primary DB → heartbeat → standby',
    '    no heartbeat for 10 s:',
    '        fence the old primary     // never two primaries',
    '        promote standby to primary',
    '        apps reconnect to the new primary',
    'keep each app ≤ 50% busy          // survivors absorb load',
    'put the copies in different zones',
  ],
  steps: [
    {
      title: 'One of everything',
      tag: 'Concept',
      body: [
        'A payments API runs as one load balancer, one app server and one database. It works fine, until any one of those machines stops.',
        '**Redundancy** means having a spare for each part. **Failover** is the act of switching to that spare, ideally automatically and fast.',
      ],
      picture: 'A twin-engine plane is built so it can still land on one engine.',
      lines: [9],
      scene: scene({ show: ['users', 'lb', 'app1', 'db1'], edges: ONE, flow: ONE, hot: ['users'] }),
      panel: [
        { label: 'copies', sub: 'of each part', value: 1, hot: true },
        { label: 'each part', sub: 'available', value: '99.9%' },
      ],
    },
    {
      title: 'Find the weak links',
      tag: 'SPOF',
      body: [
        'A **single point of failure** (SPOF) is any part whose death takes the whole system down. Here all three are.',
        'If each is up 99.9% of the time, the chain is only as good as their product: 0.999³ ≈ **99.7%**, about **26 hours** of downtime a year.',
      ],
      lines: [9],
      scene: scene({
        show: ['users', 'lb', 'app1', 'db1'], edges: ONE, hot: ['lb', 'app1', 'db1'],
        tags: { lb: 'SPOF', app1: 'SPOF', db1: 'SPOF' }, tagTones: { lb: 'accent', app1: 'accent', db1: 'accent' },
      }),
      panel: [
        { label: 'chain', sub: '0.999 × 0.999 × 0.999', value: '99.7%', hot: true },
        { label: 'downtime', sub: '0.3% of 8,760 h', value: '~26 h/yr', hot: true },
      ],
    },
    {
      title: 'Two app servers',
      tag: 'Active-active',
      body: [
        'Add `app2` and let the load balancer split traffic between both. They are **active-active**: both serve all the time, so the spare is always warm.',
        'Both must fail at once to lose the app tier: 1 − 0.001² = 99.9999%. The chain improves to ≈ 99.8% (~17.5 h a year); the LB and database are now the weak links.',
      ],
      lines: [1],
      scene: scene({
        show: ['users', 'lb', 'app1', 'app2', 'db1'], hot: ['app1', 'app2'],
        flow: [['lb', 'app1'], ['lb', 'app2']], tags: { app1: '500/s', app2: '500/s' },
      }),
      panel: [
        { label: 'app tier', sub: '1 − 0.001²', value: '99.9999%', hot: true },
        { label: 'chain', sub: 'LB × apps × DB', value: '~99.8%' },
        { label: 'downtime', sub: '', value: '~17.5 h/yr' },
      ],
    },
    {
      title: 'Heartbeats spot the dead',
      tag: 'Health check',
      body: [
        'The LB calls `GET /health` on each app every 5 s. `app2` crashes. After **3 missed checks** (~15 s) the LB marks it down and sends everything to `app1`.',
        'That detection time is the gap users feel: for ~15 s, requests routed to `app2` fail and must be retried. Faster checks shrink the gap but risk false alarms on a brief hiccup.',
      ],
      lines: [1, 2],
      scene: scene({
        show: ['users', 'lb', 'app1', 'app2', 'db1'], dark: ['app2'], hot: ['lb'],
        flow: [['lb', 'app1']], tags: { app2: 'down', lb: '3 missed' }, tagTones: { lb: 'accent' },
        packets: [{ id: 'hc', from: 'lb', to: 'app2', t: 0.6, tone: 'dark', label: '/health ✗' }],
      }),
      panel: [
        { label: 'check every', sub: '', value: '5 s' },
        { label: 'detected after', sub: '3 × 5 s', value: '~15 s', hot: true },
      ],
    },
    {
      title: 'Spares need headroom',
      tag: 'Capacity',
      body: [
        'Load is 1,000 req/s and each server can handle 1,200. Normally each takes 500 (42% busy). With `app2` gone, `app1` takes all 1,000: **83% busy**, still fine.',
        'If each could only handle 600, the survivor would face 167% of its limit and fall over too: a **cascade**. Rule of thumb: with 2 servers, keep each under 50%.',
      ],
      lines: [8],
      scene: scene({
        show: ['users', 'lb', 'app1', 'app2', 'db1'], dark: ['app2'], hot: ['app1'],
        flow: [['users', 'lb'], ['lb', 'app1'], ['app1', 'db1']],
        tags: { app1: '1,000/s · 83%', app2: 'down' }, tagTones: { app1: 'accent' },
      }),
      panel: [
        { label: 'before', sub: '500 / 1,200 each', value: '42%' },
        { label: 'after', sub: '1,000 / 1,200', value: '83%', hot: true },
        { label: 'if limit were 600', sub: '1,000 / 600', value: '167% ✗' },
      ],
    },
    {
      title: 'A standby database',
      tag: 'Active-passive',
      body: [
        '`app2` restarts and rejoins. The database is harder: two copies cannot both accept writes without conflicts. So add `db2` as a **standby**: it receives every change from `db1` but serves no traffic.',
        'That is **active-passive**. The primary also sends the standby a heartbeat every 1 s so the standby knows it is alive.',
      ],
      lines: [3],
      scene: scene({
        hot: ['db2'], flow: [['db1', 'db2']],
        tags: { db1: 'primary', db2: 'standby' }, tagTones: { db2: 'accent' },
        packets: [{ id: 'hb', from: 'db1', to: 'db2', t: 0.5, tone: 'mint' }],
      }),
      panel: [
        { label: 'db1', sub: 'reads + writes', value: 'primary' },
        { label: 'db2', sub: 'copy, no traffic', value: 'standby', hot: true },
        { label: 'heartbeat', sub: 'primary → standby', value: 'every 1 s' },
      ],
    },
    {
      title: 'Fail over to db2',
      tag: 'Failover',
      body: [
        '`db1` dies. After 10 s with no heartbeat, the system **fences** `db1` (cuts it off, so it can never come back thinking it is still primary) and promotes `db2`. Promotion takes ~20 s; apps reconnect to `db2`.',
        'Total failover ≈ 10 + 20 = **30 s** of failed writes. With asynchronous replication, changes made in the last moment before the crash (~0.5 s) may be lost.',
      ],
      lines: [4, 5, 6, 7],
      scene: scene({
        edges: POST, dark: ['db1'], hot: ['db2'],
        flow: [['app1', 'db2'], ['app2', 'db2']],
        tags: { db1: 'down', db2: 'primary' }, tagTones: { db2: 'accent' },
      }),
      panel: [
        { label: 'detect', sub: 'no heartbeat', value: '10 s' },
        { label: 'promote', sub: 'standby → primary', value: '~20 s' },
        { label: 'failover', sub: '10 + 20', value: '~30 s', hot: true },
      ],
    },
    {
      title: 'Spread across zones',
      tag: 'Multi-AZ',
      body: [
        'Two copies in the same building share power, cooling and network. One fire or bad switch kills both. So place them in different **availability zones**: separate data centres a few km apart, ~1 ms away.',
        'Here zone A holds `app1` + `db1`, zone B holds `app2` + `db2`, and the managed LB spans both. When all of zone A goes dark, zone B keeps serving.',
      ],
      lines: [9],
      scene: scene({
        edges: POST, dark: ['app1', 'db1'], mint: ['app2', 'db2'],
        flow: [['users', 'lb'], ['lb', 'app2'], ['app2', 'db2']],
        tags: { app1: 'zone A down', lb: 'spans A + B' }, tagTones: { lb: 'dark' },
        extra: zones,
      }),
      panel: [
        { label: 'zone A', sub: 'power cut', value: 'down' },
        { label: 'zone B', sub: 'app2 + db2', value: 'serving', hot: true },
        { label: 'cross-zone', sub: 'latency', value: '~1 ms' },
      ],
    },
    {
      title: 'What redundancy buys',
      tag: 'Result',
      body: [
        'With a redundant LB (99.99%), two apps (99.9999%) and a primary + standby database (~99.99%), the chain reaches ≈ **99.98%**: under 2 hours of downtime a year instead of 26.',
        'Once zone A recovers, `db1` rejoins as the new standby. The cost is roughly double the machines, plus failover logic you must test regularly. A standby that has never been failed over is only a hope.',
      ],
      lines: [1, 3, 8, 9],
      scene: scene({
        edges: POST, mint: ['lb', 'app1', 'app2', 'db2'], blush: ['db1'],
        tags: { db1: 'standby', db2: 'primary' },
        extra: zones,
      }),
      panel: [
        { label: 'before', sub: 'one of everything', value: '~26 h/yr' },
        { label: 'after', sub: '0.9999 × 0.999999 × 0.9999', value: '~1.8 h/yr', hot: true },
        { label: 'cost', sub: 'machines', value: '~2×' },
      ],
    },
  ],
}
