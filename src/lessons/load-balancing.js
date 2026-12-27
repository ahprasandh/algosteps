// System design: a load balancer in front of 3 servers. Round robin, least connections, health checks.
const N = {
  users: { id: 'users', x: -340, y: 0, label: 'users', size: 46 },
  lb: { id: 'lb', x: -160, y: 0, label: 'LB', size: 48, h: 20 },
  s1: { id: 's1', x: 40, y: -120, label: 's1', size: 46 },
  s2: { id: 's2', x: 40, y: 0, label: 's2', size: 46 },
  s3: { id: 's3', x: 40, y: 120, label: 's3', size: 46 },
}
const SERVERS = ['s1', 's2', 's3']
const EDGES = [['users', 'lb'], ...SERVERS.map((s) => ['lb', s])]

// to: servers the LB is sending to right now; down: dead servers; packets: requests on edges.
const scene = ({ hot = [], blush = [], down = [], tags = {}, to = [], back = [], packets = [], inbound = true }) => [{
  type: 'graph', id: 'sys',
  nodes: Object.keys(N).map((k) => ({
    ...N[k],
    tone: down.includes(k) ? 'dark' : hot.includes(k) ? 'accent' : blush.includes(k) ? 'blush' : 'stone',
    tag: tags[k],
  })),
  edges: EDGES.map(([a, b]) => {
    if (down.includes(b)) return { from: a, to: b, tone: 'ghost' }
    const fwd = (a === 'users' && inbound) || to.includes(b)
    const rev = back.includes(b)
    return { from: a, to: b, tone: fwd || rev ? 'accent' : undefined, flow: fwd ? true : rev ? 'back' : undefined }
  }),
  packets,
}]
const pk = (id, to, label, t = 0.6, tone) => ({ id, from: 'lb', to, t, label, tone })

export default {
  panelTitle: 'Load balancer',
  code: [
    'on request:',
    '    pool ← servers passing health checks',
    '    // round robin',
    '    s ← pool[next]; next ← (next + 1) mod len(pool)',
    '    // least connections',
    '    s ← server in pool with fewest open connections',
    '    forward request to s',
    'every 5 s, for each server:',
    '    3 failed checks in a row → remove from pool',
    '    2 passed checks in a row → add back',
  ],
  steps: [
    {
      title: 'One address, three servers',
      tag: 'Concept',
      body: [
        'An API gets **900 requests/s**, more than one server should take. We run three servers, `s1`–`s3`, each good for about **500 requests/s**.',
        'Clients only know one address: the **load balancer**. For every request it decides which server gets it.',
      ],
      picture: 'A restaurant host at the door, deciding which table each guest goes to.',
      lines: [1, 7],
      scene: scene({ hot: ['lb'], tags: { users: '900/s', lb: 'which one?' } }),
      panel: [
        { label: 'traffic', sub: 'total', value: '900/s', hot: true },
        { label: 'servers', sub: '~500/s each', value: 3 },
      ],
    },
    {
      title: 'Round robin',
      tag: 'Round robin',
      body: [
        '**Round robin** is the simplest rule: take turns. Request 1 goes to `s1`, request 2 to `s2`, request 3 to `s3`.',
        'The LB only keeps one number, the index of the next server. No measuring, no state about the servers.',
      ],
      lines: [3, 4],
      scene: scene({ to: SERVERS, blush: SERVERS, packets: [pk('a', 's1', 'r1'), pk('b', 's2', 'r2'), pk('c', 's3', 'r3')] }),
      panel: [
        { label: 'r1, r2, r3', sub: 'in turn', value: 's1, s2, s3' },
        { label: 'next', sub: 'wraps around', value: 's1', hot: true },
      ],
    },
    {
      title: 'An even split',
      tag: 'Round robin',
      body: [
        'Request 4 wraps back to `s1`, then `s2`, `s3` again. After six requests each server has two.',
        'Over a second that is 900 ÷ 3 = **300 requests/s each**, well under their 500 limit. Fair, as long as every request costs about the same.',
      ],
      lines: [4],
      scene: scene({ to: SERVERS, blush: SERVERS, tags: { s1: '300/s', s2: '300/s', s3: '300/s' }, packets: [pk('a', 's1', 'r4'), pk('b', 's2', 'r5'), pk('c', 's3', 'r6')] }),
      panel: [
        { label: 'each', sub: '900 ÷ 3', value: '300/s', hot: true },
        { label: 'limit', sub: 'per server', value: '500/s' },
      ],
    },
    {
      title: 'Not all requests are equal',
      tag: 'Problem',
      body: [
        'Most calls take 20 ms, but a **report export** takes 2 s. By bad luck `s2` got several exports, so it has **14 open connections** while the others have 3 and 4.',
        'Round robin does not look. It still sends every third request, `r7`, to the busy `s2`, where it waits behind the slow work.',
      ],
      lines: [4],
      scene: scene({ hot: ['s2'], to: ['s2'], tags: { s1: '3 open', s2: '14 open', s3: '4 open' }, packets: [pk('b', 's2', 'r7')] }),
      panel: [
        { label: 's1', sub: 'open connections', value: 3 },
        { label: 's2', sub: 'open connections', value: 14, hot: true },
        { label: 's3', sub: 'open connections', value: 4 },
      ],
    },
    {
      title: 'Least connections',
      tag: 'Least conn.',
      body: [
        'With **least connections**, the LB counts the requests still open on each server and picks the smallest. `r7` goes to `s1` (3 open), and its count rises to 4.',
        '`s2` gets nothing new until it catches up. Busy servers are naturally avoided, which suits mixed or long-lived requests.',
      ],
      lines: [5, 6, 7],
      scene: scene({ hot: ['s1'], blush: ['s2'], to: ['s1'], tags: { s1: '3 → 4 open', s2: '14 open', s3: '4 open' }, packets: [pk('a', 's1', 'r7')] }),
      panel: [
        { label: 'pick', sub: 'fewest open', value: 's1', hot: true },
        { label: 's1', sub: 'after r7', value: 4 },
        { label: 's2', sub: 'skipped', value: 14 },
        { label: 's3', sub: 'open connections', value: 4 },
      ],
    },
    {
      title: 'Health checks',
      tag: 'Health',
      body: [
        'Every **5 seconds** the LB calls `GET /health` on each server. A quick `200 OK` keeps the server in the **pool** of servers allowed to get traffic.',
        'This is how the LB learns about failures without waiting for users to hit them.',
      ],
      lines: [8],
      scene: scene({ inbound: false, to: SERVERS, packets: [pk('a', 's1', 'ok', 0.55, 'mint'), pk('b', 's2', 'ok', 0.55, 'mint'), pk('c', 's3', 'ok', 0.55, 'mint')] }),
      panel: [
        { label: 'interval', sub: 'GET /health', value: '5 s' },
        { label: 'pool', sub: 'healthy servers', value: '3 of 3', hot: true },
      ],
    },
    {
      title: 'A server dies',
      tag: 'Failure',
      body: [
        '`s3` crashes. Its health check fails at the next check, and again, and again: **3 failures in a row**, about 15 s, and the LB removes it from the pool.',
        'Requiring several failures avoids flapping on one slow reply. Requests sent to `s3` in those 15 s fail, so clients should retry.',
      ],
      lines: [8, 9],
      scene: scene({ down: ['s3'], hot: ['lb'], inbound: false, tags: { s3: 'down', lb: 'pool: 2' }, packets: [pk('c', 's3', '✕ 3', 0.55, 'dark')] }),
      panel: [
        { label: 'failed checks', sub: 'in a row', value: 3 },
        { label: 'detected', sub: '3 × 5 s', value: '~15 s' },
        { label: 'pool', sub: 'healthy servers', value: '2 of 3', hot: true },
      ],
    },
    {
      title: 'Survivors take the load',
      tag: 'Capacity',
      body: [
        'All 900 requests/s now go to two servers: 900 ÷ 2 = **450 requests/s each**, up from 300.',
        'That still fits under the 500 limit, but only just (90% busy). Plan so that losing one server leaves the rest under their limit, or one failure becomes two.',
      ],
      lines: [2, 6, 7],
      scene: scene({ down: ['s3'], hot: ['s1', 's2'], to: ['s1', 's2'], tags: { s1: '450/s', s2: '450/s', s3: 'down' }, packets: [pk('a', 's1', 'r8'), pk('b', 's2', 'r9')] }),
      panel: [
        { label: 'each', sub: '900 ÷ 2', value: '450/s', hot: true },
        { label: 'limit', sub: 'per server', value: '500/s' },
        { label: 'busy', sub: '450 ÷ 500', value: '90%' },
      ],
    },
    {
      title: 'Back in the pool',
      tag: 'Result',
      body: [
        '`s3` restarts and passes **2 checks in a row**, so the LB adds it back and load returns to 300/s each. No one had to change a config by hand.',
        'Round robin is fine when requests are alike; **least connections** handles uneven ones. Either way, health checks are what make the pool self-healing. The LB itself is run as a pair so it is not a single point of failure.',
      ],
      lines: [10],
      scene: scene({ to: SERVERS, hot: ['s3'], tags: { s1: '300/s', s2: '300/s', s3: 'back' }, packets: [pk('c', 's3', 'ok', 0.55, 'mint')] }),
      panel: [
        { label: 'passed checks', sub: 'in a row', value: 2 },
        { label: 'pool', sub: 'healthy servers', value: '3 of 3', hot: true },
        { label: 'each', sub: '900 ÷ 3', value: '300/s' },
      ],
    },
  ],
}
