// Service discovery: orders must find the live instances of the pay service while they come and go.
const N = {
  ord: { id: 'ord', x: -260, y: 60, label: 'orders', size: 48, h: 22 },
  reg: { id: 'reg', x: 290, y: 60, label: 'registry', size: 54, h: 30 },
  dns: { id: 'dns', x: -200, y: -160, label: 'DNS', size: 42 },
  lb: { id: 'lb', x: -90, y: 250, label: 'LB', size: 44 },
  p1: { id: 'p1', x: 100, y: -90, label: '.4', size: 40, h: 20 },
  p2: { id: 'p2', x: 100, y: 10, label: '.5', size: 40, h: 20 },
  p3: { id: 'p3', x: 100, y: 110, label: '.6', size: 40, h: 20 },
  p4: { id: 'p4', x: 100, y: 210, label: '.7', size: 40, h: 20 },
}
const PAY = ['p1', 'p2', 'p3', 'p4']

// One graph layer. edges: [a, b, mode] with mode 'flow' | 'back' | a tone. tags: text or [text, tone].
const scene = ({ show, tone = {}, tags = {}, edges = [], packets = [] }) => [{
  type: 'graph', id: 'sys', title: 'pay instances 10.0.1.x', titleAt: [100, -150],
  nodes: show.map((k) => {
    const t = Array.isArray(tags[k]) ? tags[k] : [tags[k]]
    return { ...N[k], tone: tone[k] || 'stone', tag: t[0], tagTone: t[1] }
  }),
  edges: edges.map(([a, b, m]) => ({
    from: a, to: b, tone: m === 'flow' || m === 'back' ? 'accent' : m,
    flow: m === 'flow' ? true : m === 'back' ? 'back' : undefined,
  })),
  packets,
}]
const beats = (ids, mode = 'flow') => ids.map((p) => [p, 'reg', mode])

export default {
  panelTitle: 'Service "pay"',
  code: [
    '// on every pay instance',
    'on start: registry.register("pay", myIp:8080)',
    'every 10 s: registry.heartbeat("pay", myIp)',
    '// in the registry',
    'drop any entry with no heartbeat for 30 s',
    '// in the caller (client-side discovery)',
    'list ← registry.lookup("pay")       // cached, refreshed on change',
    'target ← list[next++ mod len(list)]  // round robin',
    'send(target, request)',
  ],
  steps: [
    {
      title: 'Addresses keep changing',
      tag: 'Concept',
      body: [
        'Orders calls the pay service. Pay runs on 3 machines, `10.0.1.4`, `.5` and `.6`, and that list was written into orders\' config.',
        'Then `.5` crashes and the autoscaler adds `.7` at peak. Orders keeps sending a third of its calls to the dead box and never uses the new one. In the cloud, instances come and go every day.',
      ],
      picture: 'A paper phone list on the fridge: it is wrong the day someone changes their number.',
      lines: [1],
      scene: scene({
        show: ['ord', ...PAY],
        tone: { p2: 'dark', p4: 'ghost', ord: 'accent' }, tags: { p2: 'down', p4: 'unknown' },
        edges: [['ord', 'p1'], ['ord', 'p2', 'flow'], ['ord', 'p3']],
        packets: [{ id: 'c', from: 'ord', to: 'p2', t: 0.7, label: 'refused', tone: 'dark' }],
      }),
      panel: [
        { label: 'config', sub: 'hard-coded', value: '.4 .5 .6' },
        { label: 'really live', sub: '', value: '.4 .6 .7', hot: true },
        { label: 'failed calls', sub: '1 of 3 to .5', value: '33%' },
      ],
    },
    {
      title: 'A registry of who is where',
      tag: 'Registry',
      body: [
        'Fix it with a **service registry**: a small, replicated database of names to addresses. Rewind to the 3 healthy instances.',
        'Each one registers itself when it starts: "I am `pay` at `10.0.1.4:8080`". Callers ask the registry instead of trusting a config file.',
      ],
      lines: [2],
      scene: scene({
        show: ['ord', 'reg', 'p1', 'p2', 'p3'],
        tone: { reg: 'accent' }, tags: { reg: 'pay: 3' },
        edges: beats(['p1', 'p2', 'p3']),
        packets: [{ id: 'h2', from: 'p2', to: 'reg', t: 0.5, label: 'register' }],
      }),
      panel: [
        { label: 'pay', sub: 'registered', value: '.4 .5 .6', hot: true },
        { label: 'port', sub: 'each', value: 8080 },
      ],
    },
    {
      title: 'Heartbeats and expiry',
      tag: 'Health',
      body: [
        'A crashed machine cannot say goodbye. So each instance sends a **heartbeat** every 10 seconds, and the registry drops any entry silent for 30 seconds.',
        'When `.5` dies, it misses 3 heartbeats and disappears from the list within 30 seconds. Until then a few calls can still reach it, so callers keep a short timeout and retry.',
      ],
      lines: [3, 5],
      scene: scene({
        show: ['ord', 'reg', 'p1', 'p2', 'p3'],
        tone: { p2: 'dark', reg: 'accent' }, tags: { p2: 'down', reg: 'pay: 2' },
        edges: [...beats(['p1', 'p3']), ['p2', 'reg', 'ghost']],
        packets: [{ id: 'h1', from: 'p1', to: 'reg', t: 0.5, label: 'beat' }, { id: 'h3', from: 'p3', to: 'reg', t: 0.5, label: 'beat' }],
      }),
      panel: [
        { label: 'heartbeat', sub: 'every', value: '10 s' },
        { label: 'expiry', sub: '3 missed beats', value: '30 s', hot: true },
        { label: 'pay', sub: 'live', value: '.4 .6' },
      ],
    },
    {
      title: 'New instances join',
      tag: 'Scale up',
      body: [
        'Traffic grows, and the autoscaler starts `.7`. It registers on boot and is in the list about a second later.',
        'Nobody edited a config file or restarted orders. Scaling down or deploying works the same way: instances leave, and the list follows.',
      ],
      lines: [2],
      scene: scene({
        show: ['ord', 'reg', 'p1', 'p2', 'p3', 'p4'],
        tone: { p2: 'dim', p4: 'accent', reg: 'blush' }, tags: { p4: 'new', reg: 'pay: 3' },
        edges: [...beats(['p1', 'p3'], undefined), ['p4', 'reg', 'flow']],
        packets: [{ id: 'h4', from: 'p4', to: 'reg', t: 0.5, label: 'register' }],
      }),
      panel: [
        { label: 'pay', sub: 'live', value: '.4 .6 .7', hot: true },
        { label: 'time to join', sub: 'register on boot', value: '~1 s' },
      ],
    },
    {
      title: 'Client-side discovery',
      tag: 'Client-side',
      body: [
        'In **client-side discovery** orders asks the registry for the list, caches it, and gets told when it changes. Then it picks an instance itself, round robin, and calls it directly.',
        'No extra hop. The cost: every caller, in every language, needs a discovery library with load-balancing logic.',
      ],
      lines: [7, 8, 9],
      scene: scene({
        show: ['ord', 'reg', 'p1', 'p3', 'p4'],
        tone: { ord: 'accent', p4: 'blush' },
        edges: [['ord', 'reg', 'back'], ['ord', 'p1'], ['ord', 'p3'], ['ord', 'p4', 'flow'], ...beats(['p1', 'p3', 'p4'], 'dim')],
        packets: [
          { id: 'l', from: 'reg', to: 'ord', t: 0.5, label: 'list' },
          { id: 'c', from: 'ord', to: 'p4', t: 0.6, label: 'call' },
        ],
      }),
      panel: [
        { label: 'lookups', sub: 'cached in orders', value: 'on change' },
        { label: 'extra hops', sub: 'ord → pay direct', value: 0, hot: true },
        { label: 'next pick', sub: 'round robin', value: '.7' },
      ],
    },
    {
      title: 'Server-side discovery',
      tag: 'Server-side',
      body: [
        'In **server-side discovery** orders just calls one stable name, `pay.internal`, which points at a load balancer. The load balancer watches the registry and forwards each call to a live instance.',
        'Callers stay simple. The cost is one more hop, about 0.5 ms, and the load balancer itself must be redundant.',
      ],
      lines: [7, 8],
      scene: scene({
        show: ['ord', 'reg', 'lb', 'p1', 'p3', 'p4'],
        tone: { lb: 'accent', p3: 'blush' },
        edges: [['ord', 'lb', 'flow'], ['lb', 'reg', 'dim'], ['lb', 'p1'], ['lb', 'p3', 'flow'], ['lb', 'p4'], ...beats(['p1', 'p3', 'p4'], 'dim')],
        packets: [
          { id: 'c', from: 'ord', to: 'lb', t: 0.5, label: 'pay.internal' },
          { id: 'c2', from: 'lb', to: 'p3', t: 0.5 },
        ],
      }),
      panel: [
        { label: 'caller knows', sub: 'one name', value: 'pay.internal' },
        { label: 'extra hops', sub: 'via LB', value: '1 (~0.5 ms)', hot: true },
      ],
    },
    {
      title: 'Discovery through DNS',
      tag: 'DNS',
      body: [
        'The registry can also answer **DNS**: `pay.service.internal` resolves to the live addresses `.4`, `.6`, `.7`, with a 5 second TTL.',
        'Every program already speaks DNS, so nothing needs a library. But some clients cache answers far longer than the TTL, and a plain A record has no port or load info (SRV records add ports).',
      ],
      lines: [7],
      scene: scene({
        show: ['ord', 'reg', 'dns', 'p1', 'p3', 'p4'],
        tone: { dns: 'accent', ord: 'blush' }, tags: { dns: 'TTL 5 s' },
        edges: [['ord', 'dns', 'flow'], ['dns', 'reg', 'back'], ['ord', 'p1'], ['ord', 'p3', 'flow'], ['ord', 'p4'], ...beats(['p1', 'p3', 'p4'], 'dim')],
        packets: [{ id: 'l', from: 'dns', to: 'ord', t: 0.5, label: '.4 .6 .7' }],
      }),
      panel: [
        { label: 'name', sub: 'pay.service.internal', value: 'A records' },
        { label: 'answers', sub: 'live only', value: '.4 .6 .7' },
        { label: 'TTL', sub: 'if clients honour it', value: '5 s', hot: true },
      ],
    },
    {
      title: 'Choosing a style',
      tag: 'Result',
      body: [
        'All three rest on the same core: instances **register**, heartbeat every 10 s, and expire after 30 s of silence. Lookups are O(1) and served from a cache.',
        'Client-side: no extra hop, smarter clients. Server-side: simple clients, one extra hop. DNS: works with anything, but updates are only as fresh as the slowest cache.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      scene: scene({
        show: ['ord', 'reg', 'dns', 'lb', 'p1', 'p3', 'p4'],
        tone: { reg: 'mint', p1: 'mint', p3: 'mint', p4: 'mint' }, tags: { reg: 'pay: 3' },
        edges: [['ord', 'reg'], ['ord', 'lb'], ['ord', 'dns'], ['dns', 'reg'], ['lb', 'reg'], ...beats(['p1', 'p3', 'p4'])],
      }),
      panel: [
        { label: 'client-side', sub: 'extra hops', value: 0 },
        { label: 'server-side', sub: 'extra hops', value: '1' },
        { label: 'DNS', sub: 'staleness', value: '≥ TTL', hot: true },
      ],
    },
  ],
}
