// Consistent hashing: a hash ring of positions 0–99, drawn as graph nodes placed on a circle.
// Servers and keys sit at hash positions; each key belongs to the first server clockwise from it.
const R = 230
const KEYS = { u1: 4, u2: 22, u3: 45, u4: 57, u5: 66, u6: 82 }

const xy = (p) => {
  const a = (p / 100) * 2 * Math.PI
  return [Math.round(R * Math.sin(a)), Math.round(-R * Math.cos(a))]
}

// servers: { id: [position, label] }. down: server ids drawn on the ring but no longer owning keys.
// hotArcs: owners whose arcs are highlighted. hotKeys / softKeys: key tones. tags: { id: text }.
const ring = ({ servers = {}, down = [], hotServers = [], hotArcs = [], hotKeys = [], softKeys = [], keys = true, tags = {}, packets = [] }) => {
  const pts = [
    ...Object.entries(servers).map(([id, [p, label]]) => ({ id, p, label, server: true })),
    ...(keys ? Object.entries(KEYS).map(([id, p]) => ({ id, p, label: id, server: false })) : []),
  ].sort((a, b) => a.p - b.p)
  const live = pts.filter((q) => q.server && !down.includes(q.id))
  const ownerOf = (p) => (live.find((q) => q.p >= p) || live[0])?.id
  const base = (id) => id[0]
  const nodes = pts.map((q) => {
    const [x, y] = xy(q.p)
    let tone = 'stone'
    if (q.server) tone = down.includes(q.id) ? 'dark' : hotServers.includes(base(q.id)) ? 'accent' : 'stone'
    else tone = hotKeys.includes(q.id) ? 'accent' : softKeys.includes(q.id) ? 'blush' : 'stone'
    return {
      id: q.id, x, y, label: q.label, tone,
      size: q.server ? (Object.keys(servers).length > 4 ? 34 : 40) : 26, h: q.server ? 26 : 12,
      tag: tags[q.id], tagTone: tone === 'accent' ? 'accent' : 'dark',
    }
  })
  const edges = pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length]
    const span = ((b.p - a.p + 100) % 100) || 100
    const sag = R * (1 - Math.cos((span / 100) * Math.PI))
    const hot = live.length && hotArcs.includes(base(ownerOf(b.p === 0 ? 100 : b.p)))
    return { from: a.id, to: b.id, bend: -2 * sag, tone: hot ? 'accent' : undefined, flow: hot ? true : undefined }
  })
  const labels = pts.map((q) => {
    const a = (q.p / 100) * 2 * Math.PI
    const r = R + 44 + 30 * Math.max(0, Math.cos(a))
    return { type: 'text', id: 'pos:' + q.id, at: [Math.round(r * Math.sin(a)), Math.round(-r * Math.cos(a)) + 6], text: String(q.p), cls: 'idx' }
  })
  return [{ type: 'graph', id: 'ring', nodes, edges, packets }, ...labels]
}

const ABC = { A: [12, 'A'], B: [32, 'B'], C: [74, 'C'] }
const ABCD = { ...ABC, D: [51, 'D'] }
// Virtual nodes: 3 points per server. Ids A, B, D reuse the old points so they glide into place.
const VN = {
  A: [12, 'A1'], D1: [27, 'D1'], B: [32, 'B1'], A2: [39, 'A2'], D: [51, 'D2'],
  B2: [71, 'B2'], D3: [76, 'D3'], A3: [87, 'A3'], B3: [94, 'B3'],
}

export default {
  panelTitle: 'Ring 0–99',
  code: [
    'ring ← sorted list of (hash(server) mod 100, server)',
    'lookup(key):',
    '    p ← hash(key) mod 100',
    '    i ← first ring point with position ≥ p   // binary search',
    '    if none: i ← 0                           // wrap around',
    '    return ring[i].server',
    'addServer(s): insert (hash(s) mod 100, s) into ring',
    'removeServer(s): delete its points from ring',
    'virtual nodes: insert s#1, s#2, s#3 instead of s',
  ],
  steps: [
    {
      title: 'Why mod N hurts',
      tag: 'Concept',
      body: [
        'With `hash(key) mod N`, changing N from 4 to 5 moves about **80%** of keys. In a cache cluster that means a sudden wave of misses; in a database, a mass copy.',
        'Consistent hashing bends the hash space into a **ring**. Here it has positions 0–99, and our six keys `u1`–`u6` already sit at their hash positions.',
      ],
      picture: 'A clock face: every key and every server gets a spot on the dial.',
      lines: [3],
      scene: ring({ softKeys: Object.keys(KEYS) }),
      panel: [
        { label: 'mod 4 → mod 5', sub: 'keys that move', value: '80%', hot: true },
        { label: 'ring', sub: 'positions', value: '0–99' },
        { label: 'keys', sub: 'u1 … u6', value: 6 },
      ],
    },
    {
      title: 'Servers join the ring',
      tag: 'Setup',
      body: [
        'Servers are hashed onto the same ring: `A` lands at 12, `B` at 32, `C` at 74.',
        'Each server owns the arc **behind** it, back to the previous server. `B` owns 13–32 (20%), `C` owns 33–74 (42%), and `A` owns 75–99 plus 0–12 (38%), wrapping past zero.',
      ],
      lines: [1],
      scene: ring({ servers: ABC, hotServers: ['A', 'B', 'C'], tags: { A: '38%', B: '20%', C: '42%' } }),
      panel: [
        { label: 'A', sub: '75–99, 0–12', value: '38%' },
        { label: 'B', sub: '13–32', value: '20%' },
        { label: 'C', sub: '33–74', value: '42%', hot: true },
      ],
    },
    {
      title: 'Walk clockwise',
      tag: 'Lookup',
      body: [
        'To find a key\'s server, start at its position and walk **clockwise** until you hit a server.',
        '`u2` sits at 22. The next server clockwise is `B` at 32, so `B` stores `u2`. Every key in B\'s arc 13–32 goes the same way.',
      ],
      lines: [2, 3, 4, 6],
      scene: ring({ servers: ABC, hotServers: ['B'], hotArcs: ['B'], hotKeys: ['u2'], tags: { u2: '22' }, packets: [{ id: 'k', from: 'u2', to: 'B', t: 0.5 }] }),
      panel: [
        { label: 'hash(u2)', sub: 'position', value: 22 },
        { label: 'first server ≥ 22', sub: '', value: 'B @ 32', hot: true },
      ],
    },
    {
      title: 'Wrapping past zero',
      tag: 'Lookup',
      body: [
        'In code the ring is just a sorted list `[A:12, B:32, C:74]`. A **binary search** finds the first point ≥ the key: O(log n).',
        '`u6` sits at 82: nothing is ≥ 82, so we wrap to the start of the list and land on `A` at 12. `u1` at 4 also goes to `A`.',
      ],
      lines: [4, 5, 6],
      scene: ring({ servers: ABC, hotServers: ['A'], hotArcs: ['A'], hotKeys: ['u6'], softKeys: ['u1'], tags: { u6: '82' }, packets: [{ id: 'k', from: 'u1', to: 'A', t: 0.5 }] }),
      panel: [
        { label: 'sorted ring', sub: '', value: '12, 32, 74' },
        { label: 'first ≥ 82', sub: 'none, so wrap', value: 'A @ 12', hot: true },
        { label: 'A stores', sub: '', value: 'u1, u6' },
      ],
    },
    {
      title: 'Adding a server',
      tag: 'Add',
      body: [
        'New server `D` hashes to 51. It takes over 33–51, which used to be the front part of C\'s arc.',
        'Only `u3` (at 45) moves, from `C` to `D`. **1 key of 6** moves, and only between those two neighbours. Every other key keeps its server.',
      ],
      lines: [7],
      scene: ring({ servers: ABCD, hotServers: ['D'], hotArcs: ['D'], hotKeys: ['u3'], tags: { D: 'new', u3: 'C → D' } }),
      panel: [
        { label: 'D', sub: 'takes 33–51', value: '19%', hot: true },
        { label: 'keys moved', sub: 'just u3', value: '1 of 6' },
        { label: 'with mod N', sub: 'for comparison', value: '~80%' },
      ],
    },
    {
      title: 'Removing a server',
      tag: 'Remove',
      body: [
        'Now `C` crashes. Its keys `u4` (57) and `u5` (66) keep walking clockwise, past 74 and over zero, all the way to `A`.',
        'Still only C\'s keys moved, but all of them landed on **one** neighbour. `A` now owns 52–12: **61%** of the ring, while `B` owns 20% and `D` 19%.',
      ],
      lines: [8],
      scene: ring({ servers: ABCD, down: ['C'], hotServers: ['A'], hotArcs: ['A'], hotKeys: ['u4', 'u5'], softKeys: ['u1', 'u6'], tags: { C: 'down', A: '61%' } }),
      panel: [
        { label: 'A', sub: '52–99, 0–12', value: '61%', hot: true },
        { label: 'B', sub: '13–32', value: '20%' },
        { label: 'D', sub: '33–51', value: '19%' },
      ],
    },
    {
      title: 'Virtual nodes',
      tag: 'Balance',
      body: [
        'With only a few points, arcs are lumpy. The fix: hash each server **several times** (`A#1`, `A#2`, `A#3`) and place every one on the ring. These are **virtual nodes**.',
        'With 3 points each, `A`, `B` and `D` own 36%, 32% and 32%, and each stores 2 of our 6 keys. Real systems use 100 or more per server, which evens things out further.',
      ],
      lines: [9],
      scene: ring({ servers: VN, hotServers: ['A'], hotArcs: ['A'], softKeys: ['u1', 'u6'] }),
      panel: [
        { label: 'A', sub: 'A1 + A2 + A3', value: '36%', hot: true },
        { label: 'B', sub: 'B1 + B2 + B3', value: '32%' },
        { label: 'D', sub: 'D1 + D2 + D3', value: '32%' },
      ],
    },
    {
      title: 'Load spreads on failure',
      tag: 'Result',
      body: [
        'Now remove `D`. Its three arcs each pass to whoever is next clockwise: `B1`, `B2` and `A3`. Its keys `u2` and `u3` go to `B`, D3\'s arc goes to `A`, and the load splits **41% / 59%** instead of all of it landing on one machine.',
        'Cost: a lookup is a binary search over all points, O(log(servers × vnodes)). Adding or removing a server moves only about 1/N of the keys.',
      ],
      lines: [4, 8, 9],
      scene: ring({ servers: VN, down: ['D1', 'D', 'D3'], hotServers: ['A', 'B'], hotArcs: ['A', 'B'], hotKeys: ['u2', 'u3'], tags: { u2: '→ B1', u3: '→ B2' } }),
      panel: [
        { label: 'A', sub: '36% + D3 arc 5%', value: '41%' },
        { label: 'B', sub: '32% + 15% + 12%', value: '59%', hot: true },
        { label: 'keys moved', sub: 'only D\'s', value: '2 of 6' },
      ],
    },
  ],
}
