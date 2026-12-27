// Real-time updates: how Ben's phone learns that Ana just sent him a message.
const N = {
  ana: { id: 'ana', x: -300, y: -70, label: 'ana', size: 42 },
  ben: { id: 'ben', x: -300, y: 150, label: 'ben', size: 42 },
  s1: { id: 's1', x: -40, y: -70, label: 's1', size: 48, h: 24 },
  s2: { id: 's2', x: -40, y: 150, label: 's2', size: 48, h: 24 },
  bus: { id: 'bus', x: 190, y: 40, label: 'bus', size: 50, h: 26 },
}
const ONE = [['ana', 's1'], ['ben', 's1']]
const TWO = [['ana', 's1'], ['ben', 's2'], ['s1', 'bus'], ['s2', 'bus']]

const scene = ({ show = ['ana', 'ben', 's1'], edges = ONE, hot = [], dim = [], mint = [], tags = {}, tagTones = {}, flow = [], edgeTones = {}, packets = [] } = {}) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({
    ...N[k],
    tone: hot.includes(k) ? 'accent' : mint.includes(k) ? 'mint' : dim.includes(k) ? 'dim' : 'stone',
    tag: tags[k], tagTone: tagTones[k],
  })),
  edges: edges.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    const t = edgeTones[`${a}-${b}`]
    return { from: a, to: b, tone: f ? 'accent' : t, flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}]

export default {
  panelTitle: '100,000 online',
  code: [
    '// polling: ask on a timer',
    'every 5 s: GET /messages?since=t',
    '// long polling: server holds the request',
    'GET /messages?since=t     // answered on data or after 30 s',
    '// WebSocket: one upgraded, two-way connection',
    "ws ← connect('wss://chat.example/ws')",
    'ws.onmessage ← show;  ws.send(typing)',
    '// server-sent events: one-way stream',
    "es ← EventSource('/stream');  es.onmessage ← show",
    '// many servers: route through pub/sub',
    "s1: publish('user:ben', msg)  → s2 pushes to ben",
  ],
  steps: [
    {
      title: 'The server cannot call you',
      tag: 'Concept',
      body: [
        'Ana sends Ben a chat message. It reaches server `s1` in a few milliseconds. Now what? Plain HTTP is request → response: the **client always speaks first**, so `s1` has no way to knock on Ben\'s phone.',
        'Our chat app has 100,000 people online, each receiving about one message a minute. Four techniques solve this, with very different costs.',
      ],
      picture: 'Walking to the mailbox every few minutes versus having a doorbell.',
      lines: [1],
      scene: scene({
        hot: ['s1'], flow: [['ana', 's1']],
        tags: { ben: '?' }, tagTones: { ben: 'accent' },
        packets: [{ id: 'msg', from: 'ana', to: 's1', t: 0.6, label: 'hi Ben' }],
      }),
      panel: [
        { label: 'online', sub: 'users', value: '100,000', hot: true },
        { label: 'messages', sub: '100,000 / 60 s', value: '~1,667/s' },
      ],
    },
    {
      title: 'Polling: keep asking',
      tag: 'Polling',
      body: [
        'Simplest fix: Ben\'s app asks "anything new?" every 5 s. That is **polling**. On average a message waits 2.5 s before the next ask picks it up.',
        'The bill: 100,000 / 5 = **20,000 requests/s**, while only ~1,667 messages/s exist. About 92% of polls come back empty.',
      ],
      lines: [2],
      scene: scene({
        hot: ['ben'], flow: [['ben', 's1']],
        tags: { s1: '20,000 req/s' }, tagTones: { s1: 'accent' },
        packets: [{ id: 'msg', from: 'ben', to: 's1', t: 0.5, label: 'any new?' }],
      }),
      panel: [
        { label: 'requests', sub: '100,000 / 5 s', value: '20,000/s', hot: true },
        { label: 'empty', sub: '1 − 1,667 / 20,000', value: '~92%' },
        { label: 'delay', sub: 'half the interval', value: '~2.5 s' },
      ],
    },
    {
      title: 'Long polling: wait there',
      tag: 'Long poll',
      body: [
        'With **long polling** the server does not answer an empty request right away. It holds it open until a message arrives, or 30 s pass, then the app immediately asks again.',
        'Ben now hears about Ana\'s message within one network trip. Requests fall to ~4,200/s (one per message or timeout), but the servers hold ~100,000 waiting requests at any moment.',
      ],
      lines: [4],
      scene: scene({
        hot: ['s1'], flow: [['ben', 's1']],
        tags: { s1: '100,000 held' }, tagTones: { s1: 'accent' },
        packets: [{ id: 'msg', from: 'ben', to: 's1', t: 0.6, label: 'held ≤ 30 s' }],
      }),
      panel: [
        { label: 'requests', sub: 'message or 30 s timeout', value: '~4,200/s', hot: true },
        { label: 'held open', sub: 'one per user', value: '~100,000' },
        { label: 'delay', sub: 'one trip', value: '~50 ms' },
      ],
    },
    {
      title: 'WebSocket: an open pipe',
      tag: 'WebSocket',
      body: [
        'A **WebSocket** starts as one HTTP request that asks to upgrade (`101 Switching Protocols`). After that the TCP connection stays open, and either side can send at any time.',
        '`s1` pushes "hi Ben" the moment it arrives, and Ben\'s "typing…" goes up the same pipe. Each message carries ~2–6 bytes of framing instead of ~500 bytes of HTTP headers.',
      ],
      lines: [6, 7],
      scene: scene({
        hot: ['ben', 's1'], flow: [['s1', 'ben'], ['ana', 's1']],
        packets: [
          { id: 'msg', from: 's1', to: 'ben', t: 0.3, label: 'hi Ben' },
          { id: 'typ', from: 's1', to: 'ben', t: 0.75, tone: 'blush', label: 'typing…', labelTone: 'dark' },
        ],
      }),
      panel: [
        { label: 'connections', sub: 'one per user', value: '100,000', hot: true },
        { label: 'direction', sub: 'either side sends', value: 'both ways' },
        { label: 'overhead', sub: 'per message', value: '~2–6 B' },
      ],
    },
    {
      title: 'SSE: a one-way stream',
      tag: 'SSE',
      body: [
        '**Server-sent events** keep one plain HTTP response open and stream `text/event-stream` lines down it. Only the server talks on it; Ben sends his own messages with ordinary `POST` requests.',
        'In return it is simple: it works through normal proxies, and the browser reconnects by itself, resuming from the last event id. Great for feeds, notifications, live scores and streamed AI answers.',
      ],
      lines: [9],
      scene: scene({
        hot: ['ben'], flow: [['s1', 'ben'], ['ana', 's1']],
        tags: { ana: 'POST' },
        packets: [{ id: 'msg', from: 's1', to: 'ben', t: 0.5, label: 'event: hi Ben' }],
      }),
      panel: [
        { label: 'connections', sub: 'one per user', value: '100,000', hot: true },
        { label: 'direction', sub: 'server → client', value: 'one way' },
        { label: 'reconnect', sub: 'built in', value: 'automatic' },
      ],
    },
    {
      title: 'Counting connections',
      tag: 'Scale',
      body: [
        'Open connections cost memory: buffers and TLS state come to ~20 KB each, so 100,000 users need ~2 GB. Say one server comfortably holds **50,000** connections: we need 2, `s1` and `s2`.',
        'Load balancers must allow long-lived connections, and restarting a server drops 50,000 at once. Clients should reconnect after a random delay so they do not all stampede back together.',
      ],
      lines: [6],
      scene: scene({
        show: ['ana', 'ben', 's1', 's2'], edges: TWO, hot: ['s1', 's2'],
        tags: { s1: '50,000', s2: '50,000' },
      }),
      panel: [
        { label: 'memory', sub: '100,000 × 20 KB', value: '~2 GB', hot: true },
        { label: 'per server', sub: 'comfortable limit', value: '50,000' },
        { label: 'servers', sub: '100,000 / 50,000', value: 2, hot: true },
      ],
    },
    {
      title: 'Ana and Ben on different servers',
      tag: 'Routing',
      body: [
        'Ana is connected to `s1`, Ben to `s2`. `s1` has the message but not Ben\'s connection.',
        'So servers share a **pub/sub bus** (for example Redis). `s1` publishes to channel `user:ben`; `s2`, which subscribed for the users connected to it, pushes the message down Ben\'s socket. Total extra: ~1–2 ms.',
      ],
      lines: [11],
      scene: scene({
        show: ['ana', 'ben', 's1', 's2', 'bus'], edges: TWO, hot: ['bus'],
        flow: [['ana', 's1'], ['s1', 'bus'], ['bus', 's2'], ['s2', 'ben']],
        packets: [
          { id: 'msg', from: 's1', to: 'bus', t: 0.5, label: 'user:ben' },
          { id: 'typ', from: 's2', to: 'ben', t: 0.5, tone: 'mint', label: 'hi Ben', labelTone: 'dark' },
        ],
      }),
      panel: [
        { label: 'ana', sub: 'connected to', value: 's1' },
        { label: 'ben', sub: 'connected to', value: 's2' },
        { label: 'bus hop', sub: 's1 → bus → s2', value: '~1–2 ms', hot: true },
      ],
    },
    {
      title: 'Pick the lightest tool',
      tag: 'Result',
      body: [
        'Rare updates (a dashboard every 30 s): **polling** is fine and simplest. Server-to-client streams: **SSE**. Two-way, chatty traffic like chat, games or collaborative editing: **WebSockets**. Long polling is mostly a fallback.',
        'For our chat: 20,000 req/s of mostly empty polls with 2.5 s delay become 100,000 open sockets on 2 servers with instant delivery.',
      ],
      lines: [2, 6, 9],
      scene: scene({
        show: ['ana', 'ben', 's1', 's2', 'bus'], edges: TWO, mint: ['ben'],
        tags: { ben: 'instant', s1: 'WebSocket', s2: 'WebSocket' }, tagTones: { ben: 'accent' },
      }),
      panel: [
        { label: 'polling', sub: '20,000 req/s', value: '~2.5 s' },
        { label: 'long poll', sub: '~4,200 req/s', value: '~50 ms' },
        { label: 'WebSocket', sub: '100,000 sockets', value: 'instant', hot: true },
        { label: 'SSE', sub: 'one way', value: 'instant' },
      ],
    },
  ],
}
