// Content delivery: edge servers near users pull from one far-away origin and cache by headers.
const N = {
  ana: { id: 'ana', x: -300, y: 170, label: 'Ana', size: 40 },
  syd: { id: 'syd', x: -110, y: 130, label: 'SYD', size: 48, h: 22 },
  ben: { id: 'ben', x: -300, y: -150, label: 'Ben', size: 40 },
  lon: { id: 'lon', x: -110, y: -110, label: 'LON', size: 48, h: 22 },
  origin: { id: 'origin', x: 210, y: 10, label: 'origin', size: 58, h: 30 },
}
const ALL = [['ana', 'syd'], ['syd', 'origin'], ['ben', 'lon'], ['lon', 'origin']]
const CITIES = [
  { type: 'text', id: 'c1', at: [-205, 215], text: 'Sydney', cls: 'idx' },
  { type: 'text', id: 'c2', at: [-205, -190], text: 'London', cls: 'idx' },
  { type: 'text', id: 'c3', at: [210, 80], text: 'Virginia', cls: 'idx' },
]

// edges: which links exist this step (default: through the edges). `direct` draws Ana → origin.
const scene = ({ hot = [], dim = [], mint = [], tags = {}, flow = [], packets = [], edges = ALL, show = Object.keys(N) }) => [
  {
    type: 'graph', id: 'net',
    nodes: show.map((k) => ({
      ...N[k],
      tone: hot.includes(k) ? 'accent' : mint.includes(k) ? 'mint' : dim.includes(k) ? 'dim' : 'stone',
      tag: tags[k],
    })),
    edges: edges.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
      const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
      return { from: a, to: b, tone: f ? 'accent' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
    }),
    packets,
  },
  ...CITIES.filter((c) => c.id !== 'c2' || show.includes('lon')),
]

export default {
  panelTitle: 'Latency',
  code: [
    'GET cdn.shop.example/hero.jpg',
    '    edge ← nearest edge to the user        // via DNS',
    '    if edge has hero.jpg and it is fresh:',
    '        return it                          // hit',
    '    resp ← edge fetches from origin        // origin pull',
    '    if resp has Cache-Control: max-age=N:',
    '        edge keeps it for N seconds',
    '    return resp',
  ],
  steps: [
    {
      title: 'One server, far away',
      tag: 'Concept',
      body: [
        'A shop runs its only server, the **origin**, in Virginia. Ana opens the home page from Sydney, and the 500 KB `hero.jpg` has to cross the planet.',
        'One round trip Sydney ↔ Virginia takes about **200 ms**, no matter how fast the server is. Light in fibre is simply not quicker.',
      ],
      picture: 'Shipping every parcel from one central factory instead of from a warehouse in each town.',
      lines: [1],
      scene: scene({ hot: ['origin'], show: ['ana', 'origin'], edges: [['ana', 'origin']], flow: [['ana', 'origin']], packets: [{ id: 'p', from: 'ana', to: 'origin', t: 0.5, label: 'hero.jpg?' }] }),
      panel: [
        { label: 'Ana ↔ origin', sub: 'one round trip', value: '200 ms', hot: true },
        { label: 'file', sub: 'hero.jpg', value: '500 KB' },
      ],
    },
    {
      title: 'Put servers near users',
      tag: 'Edge',
      body: [
        'A **CDN** (content delivery network) runs cache servers, called **edges**, in many cities. Here we show two: Sydney and London.',
        'DNS answers `cdn.shop.example` with the address of the edge closest to the user. Ana now talks to the Sydney edge, only 10 ms away.',
      ],
      lines: [2],
      scene: scene({ hot: ['syd', 'lon'], dim: ['ben'], flow: [['ana', 'syd']], packets: [{ id: 'p', from: 'ana', to: 'syd', t: 0.55, label: 'hero.jpg?' }] }),
      panel: [
        { label: 'Ana ↔ SYD edge', sub: 'same city', value: '10 ms', hot: true },
        { label: 'Ana ↔ origin', sub: 'what we avoid', value: '200 ms' },
      ],
    },
    {
      title: 'First request: origin pull',
      tag: 'Miss',
      body: [
        'The Sydney edge has never seen `hero.jpg`, so it is a miss. The edge fetches it from the origin itself: an **origin pull**.',
        'Ana waits 10 ms to the edge plus 200 ms from edge to origin: **210 ms**. The first visitor in each city pays the full trip.',
      ],
      lines: [3, 5],
      scene: scene({ hot: ['origin'], dim: ['ben', 'lon'], tags: { syd: 'miss' }, flow: [['syd', 'origin']], packets: [{ id: 'p', from: 'syd', to: 'origin', t: 0.5, label: 'pull' }] }),
      panel: [
        { label: 'first load', sub: '10 + 200', value: '210 ms', hot: true },
        { label: 'origin fetches', sub: 'Sydney so far', value: '1' },
      ],
    },
    {
      title: 'Headers say how long to keep',
      tag: 'Headers',
      body: [
        'The origin replies with `Cache-Control: public, max-age=86400`. That header tells the edge it may keep the file for 86,400 s, which is **one day**.',
        'The edge stores a copy, then sends it on to Ana.',
      ],
      lines: [6, 7, 8],
      scene: scene({ hot: ['syd'], dim: ['ben', 'lon'], tags: { syd: 'keep 1 day' }, flow: [['origin', 'syd'], ['syd', 'ana']], packets: [{ id: 'p', from: 'syd', to: 'ana', t: 0.45, label: 'hero.jpg' }] }),
      panel: [
        { label: 'max-age', sub: 'seconds', value: '86,400', hot: true },
        { label: 'cached for', sub: 'at the SYD edge', value: '1 day' },
      ],
    },
    {
      title: 'Everyone after Ana: a hit',
      tag: 'Hit',
      body: [
        'For the rest of the day every Sydney visitor gets `hero.jpg` straight from the edge in **10 ms**. The origin never hears about them.',
        'If 5,000 people in Sydney load the page today, the origin serves the file once instead of 5,000 times.',
      ],
      lines: [3, 4],
      scene: scene({ mint: ['syd'], dim: ['ben', 'lon', 'origin'], tags: { syd: 'hit', ana: '5,000/day' }, flow: [['syd', 'ana']], packets: [{ id: 'p', from: 'syd', to: 'ana', t: 0.45, tone: 'mint', label: 'hero.jpg' }] }),
      panel: [
        { label: 'Sydney load', sub: 'from the edge', value: '10 ms', hot: true },
        { label: 'origin fetches', sub: 'for 5,000 views', value: '1' },
      ],
    },
    {
      title: 'Each edge fills on its own',
      tag: 'Edge',
      body: [
        'Edges do not share their caches. When Ben in London asks for `hero.jpg`, the London edge misses and pulls from the origin too: 10 + 80 = **90 ms**.',
        'After that, London visitors also get 10 ms hits. So the origin sees about one fetch **per edge per day**, not one per visitor.',
      ],
      lines: [2, 3, 5],
      scene: scene({ hot: ['lon'], dim: ['ana'], tags: { lon: 'miss', syd: 'cached' }, flow: [['ben', 'lon'], ['lon', 'origin']], packets: [{ id: 'p', from: 'lon', to: 'origin', t: 0.5, label: 'pull' }] }),
      panel: [
        { label: 'Ben first load', sub: '10 + 80', value: '90 ms', hot: true },
        { label: 'origin fetches', sub: 'SYD + LON today', value: '2' },
      ],
    },
    {
      title: 'Not everything belongs there',
      tag: 'Headers',
      body: [
        'Ana\'s cart page is personal. The origin marks it `Cache-Control: no-store`, so the edge passes it straight through and keeps nothing.',
        'To change a cached file, do not wait a day: publish it under a **new name**, like `hero.v2.jpg`. The page links to the new name, and every edge misses once and pulls it.',
      ],
      lines: [5, 6],
      scene: scene({ hot: ['origin'], dim: ['ben', 'lon'], tags: { syd: 'no-store' }, flow: [['ana', 'syd'], ['syd', 'origin']], packets: [{ id: 'p', from: 'syd', to: 'origin', t: 0.5, label: '/cart' }] }),
      panel: [
        { label: '/cart', sub: 'no-store, every time', value: '210 ms', hot: true },
        { label: 'hero.v2.jpg', sub: 'new name, new cache', value: '1 pull' },
      ],
    },
    {
      title: 'What the CDN saves',
      tag: 'Result',
      body: [
        'Static files now load in **10 ms** instead of 200 ms for most users, and the origin serves each file roughly once per edge per day instead of once per view.',
        'The cost: you pay the CDN, the first visitor per city still waits, and stale copies live until `max-age` runs out unless you rename the file.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8],
      scene: scene({ mint: ['syd', 'lon'], tags: { syd: '10 ms', lon: '10 ms', origin: '2 pulls' } }),
      panel: [
        { label: 'hit latency', sub: 'was 200 ms', value: '10 ms', hot: true },
        { label: 'origin fetches', sub: 'per file per day', value: '1 per edge' },
      ],
    },
  ],
}
