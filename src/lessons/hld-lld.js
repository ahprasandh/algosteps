// System design: one design (concert ticket booking) seen at two zoom levels.
// HLD = the service graph. LLD = classes, API and the seats table inside the booking service.
const H = {
  client: { id: 'client', x: -330, y: 40, label: 'fans', size: 42 },
  gw: { id: 'gw', x: -200, y: 40, label: 'gateway', size: 50 },
  book: { id: 'book', x: -60, y: 40, label: 'booking', size: 54, h: 24 },
  cache: { id: 'cache', x: -60, y: -100, label: 'cache', size: 46 },
  pay: { id: 'pay', x: 90, y: -70, label: 'pay', size: 44 },
  db: { id: 'db', x: 90, y: 160, label: 'DB', size: 52, h: 30 },
  queue: { id: 'queue', x: 100, y: 45, label: 'queue', size: 44 },
  email: { id: 'email', x: 230, y: 45, label: 'email', size: 44 },
}
const HE = [['client', 'gw'], ['gw', 'book'], ['book', 'cache'], ['book', 'pay'], ['book', 'db'], ['book', 'queue'], ['queue', 'email']]
const ALL = Object.keys(H)

// LLD: the classes inside the booking service.
const C = {
  Event: { id: 'Event', x: 130, y: -90, label: 'Event', size: 56 },
  Seat: { id: 'Seat', x: 300, y: -90, label: 'Seat', size: 56 },
  Booking: { id: 'Booking', x: 300, y: 90, label: 'Booking', size: 62 },
  User: { id: 'User', x: 130, y: 90, label: 'User', size: 56 },
}
const CE = [['Event', 'Seat', 'n'], ['Booking', 'Seat', 'n'], ['User', 'Booking', 'n']]

const hld = ({ show = ALL, hot = [], dim = [], tags = {}, flow = [], packets = [] }) => ({
  type: 'graph', id: 'hld',
  nodes: show.map((k) => ({ ...H[k], tag: tags[k], tone: hot.includes(k) ? 'accent' : dim.includes(k) ? 'dim' : 'stone' })),
  edges: HE.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    const faded = dim.includes(a) && dim.includes(b)
    return { from: a, to: b, tone: f ? 'accent' : faded ? 'dim' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
})
const lld = ({ hot = [], tags = {} } = {}) => ({
  type: 'graph', id: 'lld', directed: true,
  nodes: Object.values(C).map((n) => ({ ...n, tone: hot.includes(n.id) ? 'accent' : 'blush', tag: tags[n.id] })),
  edges: CE.map(([a, b, w]) => ({ from: a, to: b, w: `1:${w}`, tone: hot.includes(a) && hot.includes(b) ? 'accent' : undefined })),
})
// The seats table (LLD schema).
// Header row is drawn as ghost cells: floor column labels would hide behind the cells.
const HEAD = ['seat', 'state', 'by', 'ttl'].map((v) => ({ v, tone: 'ghost' }))
const seats = ({ hot = [], tones = {}, marks = [], rows } = {}) => ({
  type: 'grid', id: 'seats', at: [190, -130], cell: 50,
  rows: [HEAD, ...(rows || [['A11', 'sold', 'u3', '–'], ['A12', 'held', 'u7', '9m'], ['A13', 'free', '–', '–']])],
  hot: hot.map(([r, c]) => [r + 1, c]),
  tones: Object.fromEntries(Object.entries(tones).map(([k, t]) => { const [r, c] = k.split(','); return [`${+r + 1},${c}`, t] })),
  marks: marks.map((m) => ({ ...m, r: m.r + 1 })),
})
const ZOOM = ['client', 'gw', 'book']

export default {
  panelTitle: 'Design doc',
  code: [
    'design doc: concert ticket booking',
    '    1. requirements   // what it must do, what must never happen',
    '    2. numbers        // users, reads/s, writes/s, storage',
    '    3. HLD            // boxes + how data flows between them',
    '    4. pick the riskiest box → booking service',
    '    5. LLD            // classes, API, schema for that box',
    '    6. check the LLD against the numbers',
    '    7. bottlenecks, failures, what comes next',
  ],
  steps: [
    {
      title: 'Two zoom levels',
      tag: 'Concept',
      body: [
        'A **high-level design** (HLD) shows the boxes: which services exist, where data lives and how requests flow. A **low-level design** (LLD) opens one box: its classes, its API and its tables.',
        'We will design concert ticket booking and move from one level to the other, the way a design doc or an interview does.',
      ],
      picture: 'A city map shows the buildings and roads; a floor plan shows the rooms inside one building.',
      lines: [1],
      scene: [hld({})],
      panel: [
        { label: 'HLD', sub: 'services + data flow', value: 'map', hot: true },
        { label: 'LLD', sub: 'classes, API, schema', value: 'floor plan' },
      ],
    },
    {
      title: 'Requirements and numbers',
      tag: 'Scope',
      body: [
        'Fans view the seat map, **hold** seats for 10 minutes while paying, then get an email ticket. One rule must never break: a seat is never sold twice.',
        'Numbers: 50,000 seats, 200,000 fans in the first 10 minutes. If each fan refreshes the map 10 times, that is 2,000,000 reads in 600 s ≈ 3,300 reads/s. About 100,000 hold attempts ≈ 170 writes/s.',
      ],
      lines: [2, 3],
      scene: [hld({ hot: ['client'], dim: ALL.filter((k) => k !== 'client'), tags: { client: '200,000 fans' } })],
      panel: [
        { label: 'seats', sub: 'one concert', value: '50,000' },
        { label: 'reads', sub: '2,000,000 ÷ 600 s', value: '~3,300/s', hot: true },
        { label: 'writes', sub: '100,000 ÷ 600 s', value: '~170/s', hot: true },
      ],
    },
    {
      title: 'HLD: boxes and flow',
      tag: 'HLD',
      body: [
        'Fans hit a **gateway** (TLS, auth, rate limits), which routes to the booking service. Booking reads and writes seats in the database, calls a payment provider and drops "send ticket" jobs on a queue.',
        'At this level we only care about responsibilities and arrows, not code.',
      ],
      lines: [4],
      scene: [hld({ hot: ['gw', 'book', 'db'], flow: [['client', 'gw'], ['gw', 'book'], ['book', 'db']], packets: [{ id: 'r', from: 'gw', to: 'book', t: 0.5, label: 'hold A12' }] })],
      panel: [
        { label: 'services', sub: 'gateway, booking, email', value: 3, hot: true },
        { label: 'stores', sub: 'DB, cache, queue', value: 3 },
      ],
    },
    {
      title: 'HLD: decisions',
      tag: 'HLD',
      body: [
        'The numbers drive the choices. The 3,300 reads/s of seat maps come from a **cache** refreshed every second; a map one second old is fine.',
        'The 170 writes/s go to one primary database, because "never sell twice" needs a single source of truth. Emails go through the queue so a slow mail server never blocks a booking.',
      ],
      lines: [3, 4],
      scene: [hld({ hot: ['cache', 'db', 'queue'], tags: { cache: '3,300 reads/s', db: '170 writes/s', queue: 'async' }, flow: [['book', 'cache'], ['book', 'db'], ['book', 'queue']] })],
      panel: [
        { label: 'seat map', sub: 'cache, 1 s stale', value: '3,300/s', hot: true },
        { label: 'holds', sub: 'one primary DB', value: '170/s', hot: true },
        { label: 'emails', sub: 'queue, retried', value: 'async' },
      ],
    },
    {
      title: 'Zoom in: classes',
      tag: 'LLD',
      body: [
        'The riskiest box is **booking**: that is where double-selling would happen. So we open it.',
        'Its model: an `Event` has many `Seat`s; a `User` makes `Booking`s; a `Booking` covers one or more seats. A hold is just a seat state with an expiry, not a separate object.',
      ],
      lines: [5, 6],
      scene: [hld({ show: ZOOM, hot: ['book'], dim: ['client', 'gw'] }), lld({ hot: ['Seat'], tags: { Seat: 'free · held · sold' } })],
      panel: [
        { label: 'classes', sub: 'Event, Seat, Booking, User', value: 4, hot: true },
        { label: 'seat states', sub: 'free → held → sold', value: 3 },
      ],
    },
    {
      title: 'LLD: the API',
      tag: 'LLD',
      body: [
        'Three calls cover the flow. `GET /events/42/seats` returns the map. `POST /events/42/holds {seats: ["A12"]}` returns `201` with a `holdId` and expiry, or `409` if the seat is taken.',
        '`POST /bookings {holdId, paymentToken}` charges the card and turns the hold into a sale. The hold expires on its own after 10 minutes if payment never comes.',
      ],
      lines: [6],
      scene: [hld({ show: ZOOM, hot: ['book'], dim: ['client'], flow: [['gw', 'book']], packets: [{ id: 'r', from: 'gw', to: 'book', t: 0.5, label: 'POST /holds' }] }), lld({ hot: ['Seat', 'Booking'] })],
      panel: [
        { label: 'GET /seats', sub: 'seat map', value: '200' },
        { label: 'POST /holds', sub: 'hold 10 min', value: '201 / 409', hot: true },
        { label: 'POST /bookings', sub: 'pay + confirm', value: '201' },
      ],
    },
    {
      title: 'LLD: the schema',
      tag: 'LLD',
      body: [
        'One row per seat: `seats(event_id, seat, state, held_by, hold_until)`, keyed by `(event_id, seat)`. 50,000 rows of about 100 bytes is only 5 MB.',
        'Here A11 is sold, A12 is **held** by user u7 with 9 minutes left, A13 is free.',
      ],
      lines: [6],
      scene: [hld({ show: ZOOM, hot: ['book'], dim: ['client', 'gw'] }), seats({ hot: [[1, 1]], tones: { '0,1': 'dark', '2,1': 'mint' } })],
      panel: [
        { label: 'rows', sub: 'one per seat', value: '50,000', hot: true },
        { label: 'size', sub: '50,000 × 100 B', value: '5 MB' },
        { label: 'key', sub: 'event_id + seat', value: 'PK' },
      ],
    },
    {
      title: 'Check it: two fans, one seat',
      tag: 'Check',
      body: [
        'Users u8 and u9 both try to hold A13 at the same moment. Each runs `UPDATE seats SET state=held … WHERE seat=A13 AND state=free`.',
        'The database applies them one at a time: the first changes **1 row** and wins, the second changes 0 rows and gets `409`. No locks in app code, and 170 such writes/s is easy for one indexed table.',
      ],
      lines: [7],
      scene: [hld({ show: ZOOM, hot: ['book'], dim: ['client'], flow: [['gw', 'book']] }), seats({
        rows: [['A11', 'sold', 'u3', '–'], ['A12', 'held', 'u7', '9m'], ['A13', 'held', 'u8', '10m']],
        hot: [[2, 1], [2, 2]], tones: { '0,1': 'dark', '1,1': 'blush' }, marks: [{ r: 2, c: 2, label: 'u9 → 409', tone: 'dark' }],
      })],
      panel: [
        { label: 'u8', sub: '1 row updated', value: 'wins', hot: true },
        { label: 'u9', sub: '0 rows updated', value: '409' },
        { label: 'load', sub: 'single primary', value: '170/s' },
      ],
    },
    {
      title: 'Back to the map',
      tag: 'Result',
      body: [
        'The doc went **requirements → numbers → HLD → riskiest box → LLD → check**. The LLD fed back into the HLD: one primary DB is enough, the cache absorbs the reads.',
        'Next would be failures and bottlenecks: what if payment is slow, or the cache dies at on-sale time?',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8],
      scene: [hld({ hot: ['book'], tags: { cache: '3,300/s', db: '170/s' } })],
      panel: [
        { label: 'HLD', sub: '3 services, 3 stores', value: 'done', hot: true },
        { label: 'LLD', sub: '4 classes, 3 calls, 1 table', value: 'done' },
        { label: 'next', sub: 'failure + bottlenecks', value: '7' },
      ],
    },
  ],
}
