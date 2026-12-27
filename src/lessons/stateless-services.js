// System design: session state in server memory (and sticky sessions) vs a shared session store.
const N = {
  ana: { id: 'ana', x: -340, y: 0, label: 'Ana', size: 44 },
  lb: { id: 'lb', x: -170, y: 0, label: 'LB', size: 46 },
  s1: { id: 's1', x: 20, y: -110, label: 's1', size: 48 },
  s2: { id: 's2', x: 20, y: 110, label: 's2', size: 48 },
  store: { id: 'store', x: 210, y: 0, label: 'redis', size: 54, h: 28 },
}
const EDGES = [['ana', 'lb'], ['lb', 's1'], ['lb', 's2'], ['s1', 'store'], ['s2', 'store']]

// show: which nodes exist this step; flow: [from, to] pairs that animate; down: dead servers.
const scene = ({ show = ['ana', 'lb', 's1', 's2'], hot = [], blush = [], down = [], tags = {}, flow = [], packets = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({
    ...N[k],
    tone: down.includes(k) ? 'dark' : hot.includes(k) ? 'accent' : blush.includes(k) ? 'blush' : 'stone',
    tag: tags[k],
  })),
  edges: EDGES.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
    if (down.includes(a) || down.includes(b)) return { from: a, to: b, tone: 'ghost' }
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    return { from: a, to: b, tone: f ? 'accent' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}]
const ALL = ['ana', 'lb', 's1', 's2', 'store']

export default {
  panelTitle: 'Ana\'s session',
  code: [
    '// stateful: the session lives in one server\'s memory',
    'on login: memory[sid] ← { user, cart }',
    '// stateless: the session lives in a shared store',
    'on login:',
    '    sid ← random id',
    '    store.set("sess:" + sid, { user, cart }, ttl 30 min)',
    '    reply with cookie sid',
    'on any request, on any server:',
    '    session ← store.get("sess:" + cookie.sid)   // ~1 ms',
  ],
  steps: [
    {
      title: 'Where does the cart live?',
      tag: 'Concept',
      body: [
        'Ana logs in to a shop and puts **3 items** in her cart. The request landed on `s1`, which keeps her **session** (who she is, what is in the cart) in its own memory.',
        'That is **state**: data a server must remember between one request and the next.',
      ],
      picture: 'A waiter who keeps your order in his head: fine until a different waiter brings the bill.',
      lines: [1, 2],
      scene: scene({ hot: ['s1'], tags: { s1: 'Ana: cart 3' }, flow: [['ana', 'lb'], ['lb', 's1']], packets: [{ id: 'r', from: 'lb', to: 's1', t: 0.55, label: 'login' }] }),
      panel: [
        { label: 'stored on', sub: 'server memory', value: 's1', hot: true },
        { label: 'cart', sub: 'items', value: 3 },
      ],
    },
    {
      title: 'The next click goes elsewhere',
      tag: 'Problem',
      body: [
        'Ana clicks **checkout**. The load balancer uses round robin, so this request goes to `s2`.',
        '`s2` has never seen Ana. It finds no session, so she gets the login page and an **empty cart**. Same user, two servers, two different answers.',
      ],
      lines: [2],
      scene: scene({ hot: ['s2'], tags: { s1: 'Ana: cart 3', s2: 'no session' }, flow: [['ana', 'lb'], ['lb', 's2']], packets: [{ id: 'r', from: 'lb', to: 's2', t: 0.55, label: 'checkout' }] }),
      panel: [
        { label: 'handled by', sub: 'round robin', value: 's2', hot: true },
        { label: 'cart seen', sub: 's2 memory', value: 0 },
      ],
    },
    {
      title: 'Sticky sessions',
      tag: 'Workaround',
      body: [
        'A quick fix: **sticky sessions**. The load balancer sets a cookie `srv=s1` and sends every request carrying it back to `s1`.',
        'Ana now always lands on the server that knows her, and her cart shows 3 items again.',
      ],
      lines: [2],
      scene: scene({ hot: ['lb'], blush: ['s1'], tags: { lb: 'srv=s1', s1: 'Ana: cart 3' }, flow: [['ana', 'lb'], ['lb', 's1']], packets: [{ id: 'r', from: 'lb', to: 's1', t: 0.55, label: 'checkout' }] }),
      panel: [
        { label: 'cookie', sub: 'set by LB', value: 'srv=s1', hot: true },
        { label: 'cart', sub: 'items', value: 3 },
      ],
    },
    {
      title: 'Stuck with uneven load',
      tag: 'Problem',
      body: [
        'Stickiness pins users for their whole session. `s1` happens to hold **600 active users**, `s2` only **200**, and the LB cannot move anyone without logging them out.',
        'A new server added during a rush only gets brand-new visitors, so it barely helps.',
      ],
      lines: [2],
      scene: scene({ hot: ['s1'], tags: { s1: '600 users', s2: '200 users' }, flow: [['lb', 's1']] }),
      panel: [
        { label: 's1', sub: 'pinned users', value: 600, hot: true },
        { label: 's2', sub: 'pinned users', value: 200 },
      ],
    },
    {
      title: 'A crash loses sessions',
      tag: 'Failure',
      body: [
        '`s1` crashes (or is simply restarted for a deploy). Everything in its memory is gone: **600 users** are logged out and Ana\'s cart is empty.',
        'Sticky sessions hide the problem; they do not remove it. The state is still trapped inside one machine.',
      ],
      lines: [2],
      scene: scene({ down: ['s1'], hot: ['ana'], tags: { s1: 'down', ana: 'logged out' }, flow: [['ana', 'lb'], ['lb', 's2']] }),
      panel: [
        { label: 'sessions lost', sub: 'were on s1', value: 600, hot: true },
        { label: 'cart', sub: 'items', value: 0 },
      ],
    },
    {
      title: 'Move state to a store',
      tag: 'Fix',
      body: [
        'Instead, keep sessions in a **shared session store** such as Redis. On login, the server writes `sess:a7 → {Ana, cart: 3}` and gives Ana only a cookie `sid=a7`.',
        'The app servers now keep nothing between requests: they are **stateless**.',
      ],
      lines: [3, 4, 5, 6, 7],
      scene: scene({ show: ALL, hot: ['store'], tags: { store: 'sess:a7' }, flow: [['ana', 'lb'], ['lb', 's1'], ['s1', 'store']], packets: [{ id: 'r', from: 's1', to: 'store', t: 0.55, label: 'write' }] }),
      panel: [
        { label: 'cookie', sub: 'only an id', value: 'sid=a7' },
        { label: 'stored on', sub: 'shared store', value: 'redis', hot: true },
        { label: 'cart', sub: 'items', value: 3 },
      ],
    },
    {
      title: 'Any server will do',
      tag: 'Stateless',
      body: [
        'Ana\'s next click goes to `s2`. It reads `sess:a7` from the store, about **1 ms**, and sees the same 3 items.',
        'The load balancer no longer needs stickiness. Plain round robin or least connections works, and both servers share load evenly: 800 users → **400 each**.',
      ],
      lines: [8, 9],
      scene: scene({ show: ALL, hot: ['s2'], tags: { s2: 'cart 3', lb: '400 + 400' }, flow: [['ana', 'lb'], ['lb', 's2'], ['store', 's2']], packets: [{ id: 'r', from: 'store', to: 's2', t: 0.5, label: 'read' }] }),
      panel: [
        { label: 'handled by', sub: 'any server', value: 's2' },
        { label: 'lookup', sub: 'store.get', value: '~1 ms', hot: true },
        { label: 'cart', sub: 'items', value: 3 },
      ],
    },
    {
      title: 'Crash again, lose nothing',
      tag: 'Failure',
      body: [
        '`s1` crashes again. Its users\' next requests simply go to `s2`, which loads their sessions from the store. **Nobody is logged out**.',
        'Deploys, restarts and adding or removing servers become routine, because no server holds anything that cannot be rebuilt.',
      ],
      lines: [8, 9],
      scene: scene({ show: ALL, down: ['s1'], hot: ['s2'], tags: { s1: 'down', s2: 'cart 3', ana: 'still in' }, flow: [['ana', 'lb'], ['lb', 's2'], ['store', 's2']], packets: [{ id: 'r', from: 'store', to: 's2', t: 0.5, label: 'read' }] }),
      panel: [
        { label: 'sessions lost', sub: 'kept in store', value: 0, hot: true },
        { label: 'cart', sub: 'items', value: 3 },
      ],
    },
    {
      title: 'Push state to the edges',
      tag: 'Result',
      body: [
        'A **stateless service** can serve any request on any copy, which is what makes horizontal scaling and failover easy. State moves to stores built for it: a session store, a database, or a signed token in the cookie.',
        'The cost is ~1 ms per request for the lookup, and the store must itself be replicated so it does not become the new single point of failure.',
      ],
      lines: [3, 9],
      scene: scene({ show: ALL, hot: ['store'], blush: ['s1', 's2'], tags: { store: 'replicated', s1: 'stateless', s2: 'stateless' } }),
      panel: [
        { label: 'app servers', sub: 'interchangeable', value: 'stateless', hot: true },
        { label: 'extra cost', sub: 'per request', value: '~1 ms' },
      ],
    },
  ],
}
