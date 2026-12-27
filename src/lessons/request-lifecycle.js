// System design reference lesson: services as wide graph nodes, packets travelling, flowing edges.
const N = {
  user: { id: 'user', x: -260, y: 40, label: 'you', size: 40 },
  dns: { id: 'dns', x: -110, y: -70, label: 'DNS', size: 40 },
  lb: { id: 'lb', x: -60, y: 60, label: 'LB', size: 44 },
  app: { id: 'app', x: 90, y: 60, label: 'app', size: 48, h: 26 },
  cache: { id: 'cache', x: 200, y: -40, label: 'cache', size: 50 },
  db: { id: 'db', x: 230, y: 120, label: 'DB', size: 52, h: 30 },
}
const EDGES = [['user', 'dns'], ['user', 'lb'], ['lb', 'app'], ['app', 'cache'], ['app', 'db']]

// Build one graph layer: `hot` nodes get the accent tone, `flow` edges animate, `packets` travel.
const scene = ({ hot = [], dim = [], tags = {}, flow = [], packets = [], show = Object.keys(N) }) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({ ...N[k], tone: hot.includes(k) ? 'accent' : dim.includes(k) ? 'dim' : 'stone', tag: tags[k] })),
  edges: EDGES.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    return { from: a, to: b, tone: f ? 'accent' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}]

export default {
  panelTitle: 'Time so far',
  code: [
    'GET https://shop.example/item/42',
    '  1. resolve shop.example → 203.0.113.7   // DNS',
    '  2. open TCP + TLS to that address',
    '  3. load balancer picks a healthy server',
    '  4. app checks cache for item:42',
    '  5. on a miss, query the database',
    '  6. build the response, send it back',
  ],
  steps: [
    {
      title: 'One click, many hops',
      tag: 'Concept',
      body: [
        'You open `shop.example/item/42`. Before a single pixel appears, your request visits several machines, each with one job.',
        'Knowing that path is the base for every other lesson: each hop is somewhere things can be slow, break, or be scaled.',
      ],
      picture: 'Posting a letter: address lookup, sorting office, the right van, the right door.',
      lines: [1],
      scene: scene({ hot: ['user'] }),
      panel: [{ label: 'elapsed', sub: 'nothing sent yet', value: '0 ms', hot: true }],
    },
    {
      title: 'Find the address',
      tag: 'DNS',
      body: [
        'Computers route by IP address, not by name. Your browser asks **DNS** what IP `shop.example` points to.',
        'The answer is cached for a while (its TTL), so repeat visits usually skip this hop.',
      ],
      lines: [2],
      scene: scene({ hot: ['dns'], flow: [['user', 'dns']], packets: [{ id: 'q', from: 'user', to: 'dns', t: 0.6, label: 'lookup' }] }),
      panel: [{ label: 'DNS', sub: 'first visit', value: '~20 ms', hot: true }, { label: 'elapsed', sub: '', value: '20 ms' }],
    },
    {
      title: 'Open a connection',
      tag: 'Network',
      body: [
        'With the IP in hand, the browser opens a TCP connection and runs a TLS handshake so the traffic is encrypted.',
        'That is a couple of round trips before any real data moves, which is why connections get reused.',
      ],
      lines: [3],
      scene: scene({ hot: ['lb'], flow: [['user', 'lb']], packets: [{ id: 'q', from: 'user', to: 'lb', t: 0.55, label: 'TLS' }] }),
      panel: [{ label: 'handshake', sub: '2 round trips', value: '~40 ms', hot: true }, { label: 'elapsed', sub: '', value: '60 ms' }],
    },
    {
      title: 'Pick a server',
      tag: 'Load balancer',
      body: [
        'The IP belongs to a **load balancer**, not to one server. It forwards the request to an app server that is up and not overloaded.',
      ],
      lines: [4],
      scene: scene({ hot: ['app'], flow: [['lb', 'app']], packets: [{ id: 'q', from: 'lb', to: 'app', t: 0.6, label: 'GET' }] }),
      panel: [{ label: 'route', sub: 'inside the data centre', value: '~1 ms', hot: true }, { label: 'elapsed', sub: '', value: '61 ms' }],
    },
    {
      title: 'Ask the cache first',
      tag: 'Cache',
      body: [
        'The app checks an in-memory **cache** for `item:42`. A hit returns in well under a millisecond.',
        'This time it is a miss: nobody has viewed this item recently.',
      ],
      lines: [5],
      scene: scene({ hot: ['cache'], tags: { cache: 'miss' }, flow: [['app', 'cache']], packets: [{ id: 'q', from: 'app', to: 'cache', t: 0.7 }] }),
      panel: [{ label: 'cache', sub: 'miss', value: '0.5 ms', hot: true }, { label: 'elapsed', sub: '', value: '62 ms' }],
    },
    {
      title: 'Go to the database',
      tag: 'Database',
      body: [
        'On a miss the app queries the **database**, the source of truth. It reads from disk or its own memory and returns the row.',
        'The app then stores the result in the cache so the next visitor gets a hit.',
      ],
      lines: [6],
      scene: scene({ hot: ['db'], tags: { db: 'query' }, flow: [['app', 'db']], packets: [{ id: 'q', from: 'app', to: 'db', t: 0.5 }] }),
      panel: [{ label: 'query', sub: 'indexed lookup', value: '~5 ms', hot: true }, { label: 'elapsed', sub: '', value: '67 ms' }],
    },
    {
      title: 'All the way back',
      tag: 'Response',
      body: [
        'The response retraces the path: app → load balancer → your browser. The browser then fetches images and scripts, often from a CDN.',
      ],
      lines: [7],
      scene: scene({ hot: ['user'], flow: [['app', 'lb'], ['lb', 'user']], packets: [{ id: 'q', from: 'lb', to: 'user', t: 0.4, label: '200 OK' }] }),
      panel: [{ label: 'return', sub: 'same path back', value: '~20 ms', hot: true }, { label: 'elapsed', sub: '', value: '~90 ms' }],
    },
    {
      title: 'Where the time went',
      tag: 'Result',
      body: [
        'Most of the ~90 ms was **network distance**: DNS, handshakes and the trip across the internet. The work inside the data centre took under 10 ms.',
        'So the big wins are cutting round trips and moving data closer to users, which later lessons cover.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7],
      scene: scene({ dim: ['cache'], tags: { dns: '20', lb: '40', db: '6' } }),
      panel: [
        { label: 'network', sub: 'DNS + TLS + travel', value: '~80 ms', hot: true },
        { label: 'servers', sub: 'LB + app + DB', value: '~7 ms' },
      ],
    },
  ],
}
