// Case study: a chat system. Phones keep a WebSocket to a gateway; the message service stores
// every message, looks up where each recipient is connected, and falls back to push when offline.
const N = {
  alice: { id: 'alice', x: -350, y: 0, label: 'alice', size: 44 },
  gw1: { id: 'gw1', x: -210, y: 0, label: 'gw1', size: 46 },
  msg: { id: 'msg', x: -40, y: 0, label: 'msg', size: 54, h: 24 },
  sess: { id: 'sess', x: -40, y: -160, label: 'sessions', size: 56 },
  db: { id: 'db', x: -40, y: 175, label: 'DB', size: 54, h: 30 },
  gw2: { id: 'gw2', x: 130, y: 0, label: 'gw2', size: 46 },
  bob: { id: 'bob', x: 280, y: 0, label: 'bob', size: 42 },
  dee: { id: 'dee', x: 280, y: -120, label: 'dee', size: 42 },
  push: { id: 'push', x: 130, y: 175, label: 'push', size: 46 },
  cy: { id: 'cy', x: 280, y: 175, label: 'cy', size: 42 },
}
const EDGES = [['alice', 'gw1'], ['gw1', 'msg'], ['msg', 'sess'], ['msg', 'db'], ['msg', 'gw2'], ['gw2', 'bob'], ['gw2', 'dee'], ['msg', 'push'], ['push', 'cy']]
const CORE = ['alice', 'gw1', 'msg', 'sess', 'db', 'gw2', 'bob']
const ALL = Object.keys(N)

const scene = ({ show = CORE, hot = [], dim = [], dark = [], mint = [], tags = {}, flow = [], ghost = [], packets = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({
    ...N[k], tag: tags[k],
    tone: hot.includes(k) ? 'accent' : mint.includes(k) ? 'mint' : dark.includes(k) ? 'dark' : dim.includes(k) ? 'dim' : 'stone',
  })),
  edges: EDGES.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    const g = ghost.some((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    const faded = dim.includes(a) || dim.includes(b)
    return { from: a, to: b, tone: f ? 'accent' : g ? 'ghost' : faded ? 'dim' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}]

export default {
  panelTitle: 'Chat numbers',
  code: [
    'on connect(user): sessions[user] ← this gateway',
    'on send(chat, from, text):',
    '    seq ← chat.nextSeq()               // order inside the chat',
    '    DB.append(chat, seq, from, text)   // stored before anything else',
    '    ack sender: sent ✓',
    '    for m in members(chat) except from:',
    '        if sessions[m]: deliver via that gateway   // client acks → ✓✓',
    '        else: send a push notification',
    'on read(chat, user, seq): lastRead[chat, user] ← seq',
    'on reconnect(user, chat, lastSeq): send messages with seq > lastSeq',
  ],
  steps: [
    {
      title: 'What must chat do?',
      tag: 'Requirements',
      body: [
        'Alice texts Bob, and also a group with Bob, Cy and Dee. Messages should arrive in about a second when the other side is online, and **never be lost** when it is not.',
        'Inside one chat everyone sees the same order. Senders see ticks: sent ✓, delivered ✓✓, read.',
      ],
      picture: 'A post office that also rings your doorbell the moment a letter arrives, if you are home.',
      lines: [2],
      scene: scene({ show: ['alice', 'gw1', 'msg', 'gw2', 'bob'], hot: ['alice', 'bob'] }),
      panel: [
        { label: 'online', sub: 'delivery time', value: '< 1 s', hot: true },
        { label: 'offline', sub: 'stored, delivered later', value: 'no loss' },
        { label: 'ticks', sub: 'sent, delivered, read', value: 3 },
      ],
    },
    {
      title: 'Do the numbers',
      tag: 'Estimate',
      body: [
        '50 million daily users send 40 messages each: 2 billion a day ÷ 86,400 s ≈ **23,000 messages/s**, maybe 46,000 at peak.',
        'At 200 bytes each that is 400 GB of new messages a day, about 146 TB a year. At peak 10 million phones are connected at once; at 100,000 connections per gateway that is **100 gateways**.',
      ],
      lines: [2, 4],
      scene: scene({ hot: ['msg', 'gw1', 'gw2'], tags: { msg: '23,000 msg/s', db: '400 GB/day', gw1: '100,000 conns' } }),
      panel: [
        { label: 'messages', sub: '2 B ÷ 86,400 s', value: '~23,000/s', hot: true },
        { label: 'storage', sub: '2 B × 200 B', value: '400 GB/day' },
        { label: 'gateways', sub: '10 M ÷ 100,000', value: 100, hot: true },
      ],
    },
    {
      title: 'Keep a line open',
      tag: 'Gateway',
      body: [
        'Normal HTTP only lets the phone ask; the server cannot speak first. So each phone keeps one **WebSocket** open to a gateway, and either side can send at any time.',
        'Gateways only hold connections. When Alice connects to gw1 and Bob to gw2, a fast **sessions** store records who is connected where.',
      ],
      lines: [1],
      scene: scene({ hot: ['gw1', 'gw2', 'sess'], dim: ['db'], tags: { sess: 'alice→gw1 · bob→gw2' }, flow: [['alice', 'gw1'], ['bob', 'gw2'], ['msg', 'sess']] }),
      panel: [
        { label: 'alice', sub: 'WebSocket', value: 'gw1', hot: true },
        { label: 'bob', sub: 'WebSocket', value: 'gw2', hot: true },
        { label: 'session entry', sub: 'user → gateway', value: '~50 B' },
      ],
    },
    {
      title: 'Send: store first',
      tag: 'Send',
      body: [
        'Alice sends "hi" to her chat with Bob. gw1 passes it to the **message service**, which gives it the next number in that chat, `seq 812`, and writes it to the database before anything else.',
        'Only then does Alice get her single tick: sent ✓. Messages are stored by chat id and sorted by seq, so reading a chat\'s history is one range scan.',
      ],
      lines: [2, 3, 4, 5],
      scene: scene({ hot: ['msg', 'db'], tags: { db: 'chat 7 · seq 812' }, flow: [['alice', 'gw1'], ['gw1', 'msg'], ['msg', 'db']], packets: [{ id: 'm', from: 'msg', to: 'db', t: 0.35, label: 'hi' }] }),
      panel: [
        { label: 'seq', sub: 'order inside chat 7', value: 812, hot: true },
        { label: 'alice sees', sub: 'stored safely', value: 'sent ✓' },
      ],
    },
    {
      title: 'Deliver to the right gateway',
      tag: 'Deliver',
      body: [
        'The message service asks sessions where Bob is (gw2) and hands the message to gw2, which pushes it down Bob\'s open WebSocket.',
        'Bob\'s app replies with an ack, which travels back to Alice: **delivered ✓✓**. If no ack arrives, the message is still in the database, so nothing is lost.',
      ],
      lines: [6, 7],
      scene: scene({ hot: ['gw2', 'bob'], tags: { sess: 'bob → gw2' }, flow: [['msg', 'sess'], ['msg', 'gw2'], ['gw2', 'bob']], packets: [{ id: 'm', from: 'gw2', to: 'bob', t: 0.5, label: 'hi' }] }),
      panel: [
        { label: 'lookup', sub: 'sessions[bob]', value: 'gw2', hot: true },
        { label: 'alice sees', sub: 'bob\'s app acked', value: 'delivered ✓✓' },
      ],
    },
    {
      title: 'Read receipts',
      tag: 'Receipts',
      body: [
        'When Bob opens the chat, his app sends one small event: "read chat 7 up to seq 812". The service stores **lastRead** per user per chat and forwards it to Alice.',
        'One number covers every earlier message too, so receipts cost one update per chat open, not one per message.',
      ],
      lines: [9],
      scene: scene({ hot: ['bob', 'alice'], tags: { db: 'lastRead[7, bob] = 812' }, flow: [['bob', 'gw2'], ['gw2', 'msg'], ['msg', 'gw1'], ['gw1', 'alice'], ['msg', 'db']], packets: [{ id: 'm', from: 'gw2', to: 'msg', t: 0.5, label: 'read 812' }] }),
      panel: [
        { label: 'lastRead', sub: 'chat 7, bob', value: 812, hot: true },
        { label: 'writes', sub: 'per chat open', value: 1 },
        { label: 'alice sees', sub: '', value: 'read' },
      ],
    },
    {
      title: 'Offline: push, then sync',
      tag: 'Offline',
      body: [
        'Cy\'s phone is off: sessions has no entry for her. The message is already stored, so the service just asks a **push service** (Apple / Google push) to show a notification.',
        'When Cy reconnects, her app says "chat 7, I have up to seq 805" and gets 806–812 in order. The database is the source of truth; the live path is only a fast lane.',
      ],
      lines: [8, 10],
      scene: scene({ show: [...CORE, 'push', 'cy'], hot: ['push'], dim: ['cy', 'bob'], tags: { sess: 'cy: none', cy: 'has 805' }, flow: [['msg', 'sess'], ['msg', 'push'], ['push', 'cy']], packets: [{ id: 'm', from: 'push', to: 'cy', t: 0.5, label: 'notify' }] }),
      panel: [
        { label: 'cy', sub: 'no session', value: 'offline', hot: true },
        { label: 'on reconnect', sub: 'seq > 805', value: '7 msgs' },
      ],
    },
    {
      title: 'Groups: store once, fan out',
      tag: 'Groups',
      body: [
        'Alice posts in the group with Bob, Cy and Dee. The message is **stored once** under the group\'s chat id, then delivered to each other member: Bob and Dee through gw2, Cy by push.',
        'Cost grows with group size: a 200-member group means 1 write and 199 deliveries per message. That is why apps cap group size (often around 1,000) and treat huge channels differently.',
      ],
      lines: [4, 6, 7, 8],
      scene: scene({ show: ALL, hot: ['msg', 'bob', 'dee'], dim: ['cy'], tags: { msg: '1 write · 3 deliveries', db: 'stored once' }, flow: [['alice', 'gw1'], ['gw1', 'msg'], ['msg', 'db'], ['msg', 'gw2'], ['gw2', 'bob'], ['gw2', 'dee'], ['msg', 'push'], ['push', 'cy']], packets: [{ id: 'm', from: 'msg', to: 'gw2', t: 0.5 }] }),
      panel: [
        { label: 'this group', sub: '4 members', value: '1 + 3', hot: true },
        { label: '200 members', sub: 'write + deliveries', value: '1 + 199' },
        { label: 'cap', sub: 'typical', value: '~1,000' },
      ],
    },
    {
      title: 'The whole design',
      tag: 'Result',
      body: [
        '100 gateways hold 10 M WebSockets; a sessions store maps users to gateways; the message service **stores first** (23,000 msgs/s, 400 GB/day), then delivers live or by push.',
        'Sequence numbers keep order, lastRead keeps receipts cheap, and reconnect-and-sync means an offline phone never misses a message.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      scene: scene({ show: ALL, mint: ['db'], tags: { gw1: '× 100', msg: '23,000/s', db: '146 TB/yr' } }),
      panel: [
        { label: 'messages', sub: 'peak ~46,000', value: '23,000/s', hot: true },
        { label: 'connections', sub: '100 gateways', value: '10 M' },
        { label: 'storage', sub: 'per year', value: '~146 TB' },
      ],
    },
  ],
}
