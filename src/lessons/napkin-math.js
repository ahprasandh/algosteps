// System design: back-of-the-envelope sizing for a photo-sharing app. Numbers build up in the panel.
const N = {
  users: { id: 'users', x: -330, y: 20, label: 'users', size: 46 },
  cdn: { id: 'cdn', x: -130, y: -120, label: 'CDN', size: 46 },
  lb: { id: 'lb', x: -150, y: 90, label: 'LB', size: 44 },
  app: { id: 'app', x: 30, y: 90, label: 'app', size: 52, h: 24 },
  s3: { id: 's3', x: 190, y: -60, label: 'S3', size: 52, h: 30 },
  db: { id: 'db', x: 210, y: 160, label: 'meta', size: 50, h: 28 },
}
const EDGES = [['users', 'cdn'], ['users', 'lb'], ['lb', 'app'], ['app', 's3'], ['app', 'db'], ['cdn', 's3']]

// hot: accent nodes; flow: [from, to] pairs that animate; packets travel on edges.
const scene = ({ hot = [], dim = [], tags = {}, flow = [], packets = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: Object.keys(N).map((k) => ({ ...N[k], tone: hot.includes(k) ? 'accent' : dim.includes(k) ? 'dim' : 'stone', tag: tags[k] })),
  edges: EDGES.map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    return { from: a, to: b, tone: f ? 'accent' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}]

// Panel rows, defined once so every step quotes the same figures.
const R = {
  dau: { label: 'daily users', sub: 'assumed', value: '10 M' },
  views: { label: 'views/s', sub: '1 B ÷ 86,400', value: '≈ 11,600' },
  uploads: { label: 'uploads/s', sub: '1 M ÷ 86,400', value: '≈ 12' },
  peak: { label: 'peak views/s', sub: '3 × average', value: '≈ 35,000' },
  servers: { label: 'app servers', sub: '35,000 ÷ 1,400', value: 25 },
  storage: { label: 'photo storage', sub: 'per year, 3 copies', value: '≈ 2.2 PB' },
  egress: { label: 'egress', sub: 'at peak', value: '≈ 56 Gbit/s' },
}
const rows = (keys, hot) => keys.map((k) => ({ ...R[k], hot: k === hot }))

export default {
  panelTitle: 'Estimates',
  code: [
    'DAU        = 10 M users',
    'views/s    = 10 M × 100 ÷ 86,400     ≈ 11,600',
    'uploads/s  = 10 M × 10% ÷ 86,400     ≈ 12',
    'peak       = 3 × average             ≈ 35,000 views/s',
    'servers    = 35,000 ÷ (2,000 × 70%)  = 25',
    'photos/yr  = 1 M × 2 MB × 365 × 3    ≈ 2.2 PB',
    'egress     = 35,000 × 200 KB × 8     ≈ 56 Gbit/s',
  ],
  steps: [
    {
      title: 'Start from assumptions',
      tag: 'Concept',
      body: [
        'Before drawing boxes, estimate the size of the problem. Our photo app has **10 million daily users**. Each views about **100 photos** a day, and 1 in 10 uploads **one photo** a day.',
        'An uploaded photo is about **2 MB**; a feed view loads a **200 KB** resized copy. These are guesses, written down so anyone can challenge them.',
      ],
      picture: 'Like guessing how much paint a room needs: rough sizes in, a usable answer out.',
      lines: [1],
      scene: scene({ hot: ['users'], tags: { users: '10 M/day' } }),
      panel: [
        R.dau,
        { label: 'views', sub: 'per user per day', value: 100 },
        { label: 'uploads', sub: '10% of users', value: '1/day' },
        { label: 'photo', sub: 'original / feed copy', value: '2 MB / 200 KB', hot: true },
      ],
    },
    {
      title: 'Per day → per second',
      tag: 'Reads',
      body: [
        '10 M users × 100 views = **1 billion views a day**. A day has 86,400 seconds, so that is 1,000,000,000 ÷ 86,400 ≈ **11,600 views/s**.',
        'Handy shortcut: treat a day as about 100,000 s. 1 B ÷ 100 k = 10 k/s, close enough to see the scale.',
      ],
      lines: [2],
      scene: scene({ hot: ['lb'], tags: { lb: '11,600/s' }, flow: [['users', 'lb'], ['lb', 'app']], packets: [{ id: 'v', from: 'users', to: 'lb', t: 0.55, label: 'view' }] }),
      panel: rows(['dau', 'views'], 'views'),
    },
    {
      title: 'Writes are rare',
      tag: 'Writes',
      body: [
        '10% of 10 M users = **1 million uploads a day**, and 1,000,000 ÷ 86,400 ≈ **12 uploads/s**.',
        'Compare 11,600 views/s with 12 uploads/s: roughly **1,000 reads for every write**. That ratio shapes the whole design.',
      ],
      lines: [3],
      scene: scene({ hot: ['s3'], tags: { s3: '12/s' }, flow: [['users', 'lb'], ['lb', 'app'], ['app', 's3']], packets: [{ id: 'v', from: 'app', to: 's3', t: 0.55, label: 'upload' }] }),
      panel: rows(['dau', 'views', 'uploads'], 'uploads'),
    },
    {
      title: 'Plan for the peak',
      tag: 'Peak',
      body: [
        'Traffic is not flat. Evenings are busier, so size for a **peak of about 3× the average**.',
        '3 × 11,600 ≈ **35,000 views/s** at peak, and about 36 uploads/s. Average numbers tell you the bill; peak numbers tell you whether it stays up.',
      ],
      lines: [4],
      scene: scene({ hot: ['users', 'lb'], tags: { users: 'peak ×3', lb: '35,000/s' }, flow: [['users', 'lb'], ['lb', 'app']], packets: [{ id: 'v', from: 'users', to: 'lb', t: 0.35 }, { id: 'v2', from: 'users', to: 'lb', t: 0.7 }] }),
      panel: rows(['dau', 'views', 'uploads', 'peak'], 'peak'),
    },
    {
      title: 'How many servers?',
      tag: 'Compute',
      body: [
        'Each view makes one small API call (caption, likes). Say one app server handles **2,000 of those per second**, and we keep it **70% busy** for headroom: 1,400/s each.',
        '35,000 ÷ 1,400 = **25 app servers**. The photo bytes themselves do not pass through them.',
      ],
      lines: [5],
      scene: scene({ hot: ['app'], tags: { app: '× 25' }, flow: [['lb', 'app']], packets: [{ id: 'v', from: 'lb', to: 'app', t: 0.55, label: '1,400/s each' }] }),
      panel: rows(['views', 'uploads', 'peak', 'servers'], 'servers'),
    },
    {
      title: 'Storage per year',
      tag: 'Storage',
      body: [
        '1 M photos × 2 MB = **2 TB a day**. Over a year: 2 TB × 365 = **730 TB**. Kept as 3 copies for safety: 730 × 3 ≈ **2.2 PB**.',
        'The metadata row per photo is about 1 KB: 1 M × 1 KB × 365 ≈ 365 GB a year. Tiny next to the photos, so it fits in an ordinary database.',
      ],
      lines: [6],
      scene: scene({ hot: ['s3'], tags: { s3: '2.2 PB/yr', db: '365 GB/yr' }, flow: [['app', 's3'], ['app', 'db']] }),
      panel: rows(['uploads', 'peak', 'servers', 'storage'], 'storage'),
    },
    {
      title: 'Bandwidth out',
      tag: 'Network',
      body: [
        'At peak: 35,000 views/s × 200 KB = 7 GB/s. In bits that is 7 × 8 = **56 Gbit/s** leaving the system (about 19 Gbit/s on average).',
        'Uploads bring in only 12 × 2 MB ≈ 23 MB/s. Outgoing traffic is the heavy side, so photos should come from a **CDN** close to users, not from our servers.',
      ],
      lines: [7],
      scene: scene({ hot: ['cdn'], tags: { cdn: '56 Gbit/s' }, flow: [['s3', 'cdn'], ['cdn', 'users']], packets: [{ id: 'v', from: 'cdn', to: 'users', t: 0.5, label: '200 KB' }] }),
      panel: rows(['views', 'peak', 'servers', 'storage', 'egress'], 'egress'),
    },
    {
      title: 'What the numbers say',
      tag: 'Result',
      body: [
        'Reads beat writes 1,000 to 1, so **cache and CDN** matter most. Photos grow by 2.2 PB a year, so they belong in **object storage**. 25 app servers and a 365 GB/year database are modest.',
        'Napkin math only needs to be right within a factor of about 10. It tells you which parts are big before you design them.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7],
      scene: scene({ tags: { lb: '35k/s', app: '× 25', s3: '2.2 PB/yr', cdn: '56 Gbit/s', db: '365 GB/yr' } }),
      panel: rows(['views', 'peak', 'servers', 'storage', 'egress']),
    },
  ],
}
