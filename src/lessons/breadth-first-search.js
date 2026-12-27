// Breadth-first search on a 6-vertex undirected graph, starting at A.
const POS = { A: [0, 0], B: [130, -70], C: [130, 70], D: [270, -40], E: [270, 110], F: [400, 30] }
const EDGES = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'F'], ['E', 'F']]
const IDS = Object.keys(POS)
const ek = (a, b) => [a, b].sort().join('')
const adj = Object.fromEntries(IDS.map((v) => [v, EDGES.flatMap(([a, b]) => (a === v ? [b] : b === v ? [a] : [])).sort()]))

// Run BFS once and record a frame after each vertex is processed.
const frames = []
{
  const dist = { A: 0 }, parent = {}, order = ['A']
  let head = 0
  frames.push({ cur: null, head, order: [...order], dist: { ...dist }, parent: { ...parent }, fresh: [] })
  while (head < order.length) {
    const u = order[head]
    const fresh = []
    for (const w of adj[u]) if (!(w in dist)) { dist[w] = dist[u] + 1; parent[w] = u; order.push(w); fresh.push(w) }
    frames.push({ cur: u, head, order: [...order], dist: { ...dist }, parent: { ...parent }, fresh })
    head++
  }
}

const scene = (f, { final = false } = {}) => {
  const done = new Set(f.order.slice(0, f.head))
  const queued = new Set(f.order.slice(f.cur ? f.head + 1 : f.head))
  const tree = new Set(Object.entries(f.parent).map(([w, p]) => ek(w, p)))
  const nodes = IDS.map((id) => {
    const [x, y] = POS[id]
    let tone
    if (final) tone = id === 'A' ? 'accent' : 'dark'
    else if (id === f.cur) tone = 'accent'
    else if (done.has(id)) tone = 'dark'
    else if (queued.has(id)) tone = 'blush'
    const d = f.dist[id]
    return { id, x, y, tone, tag: d === undefined ? undefined : `d=${d}`, tagTone: f.fresh.includes(id) ? 'accent' : 'dark' }
  })
  const edges = EDGES.map(([a, b]) => {
    const k = ek(a, b)
    let tone
    if (f.cur && (a === f.cur || b === f.cur)) tone = f.fresh.includes(a === f.cur ? b : a) ? 'accent' : 'dim'
    else if (tree.has(k)) tone = 'dark'
    else if (final) tone = 'ghost'
    return { from: a, to: b, tone }
  })
  const head = f.cur ? f.head : f.head
  const cells = Array.from({ length: 6 }, (_, i) => {
    const v = f.order[i]
    if (v === undefined) return { v: '', tone: 'ghost' }
    if (final) return { v, tone: 'dark' }
    if (v === f.cur) return { v, tone: 'accent' }
    if (i < head) return { v, tone: 'dim' }
    return { v, tone: 'blush' }
  })
  const pointers = []
  if (!final) {
    const front = f.cur ? f.head + 1 : f.head
    if (front < f.order.length) {
      pointers.push({ i: front, label: 'front' })
      pointers.push({ i: f.order.length - 1, label: 'back', tone: 'quiet' })
    }
  }
  return [
    { type: 'graph', id: 'g', nodes, edges },
    { type: 'array', id: 'q', at: [-60, 200], title: 'queue', cells, pointers, index: true },
  ]
}

export default {
  panelTitle: 'BFS state',
  code: [
    'bfs(G, s):',
    '    dist[s] ← 0, queue ← [s]',
    '    while queue not empty:',
    '        u ← queue.popFront()',
    '        for w in adj[u]:',
    '            if w not seen:',
    '                dist[w] ← dist[u] + 1',
    '                queue.pushBack(w)',
    '    return dist',
  ],
  steps: [
    {
      title: 'Explore in rings',
      tag: 'Concept',
      body: [
        '**Breadth-first search** (BFS) explores a graph outward from a start vertex, one ring at a time: first everything 1 edge away, then 2 edges away, and so on.',
        'The tool that keeps the rings in order is a **queue**: first in, first out.',
      ],
      picture: 'Ripples spreading from a stone dropped in a pond.',
      lines: [1],
      scene: [
        { type: 'graph', id: 'g', nodes: IDS.map((id) => ({ id, x: POS[id][0], y: POS[id][1] })), edges: EDGES.map(([a, b]) => ({ from: a, to: b })) },
        { type: 'array', id: 'q', at: [-60, 200], title: 'queue', cells: Array.from({ length: 6 }, () => ({ v: '', tone: 'ghost' })) },
      ],
      panel: [
        { label: 'start', sub: 'source vertex', value: 'A' },
        { label: 'V, E', sub: 'graph size', value: '6, 7' },
      ],
    },
    {
      title: 'Seed the queue',
      tag: 'Start',
      body: [
        'A is 0 edges from itself, so `dist[A] = 0`. Put A in the queue and mark it **seen** so it is never added twice.',
      ],
      lines: [2],
      scene: scene(frames[0]),
      panel: [
        { label: 'queue', sub: 'front → back', value: 'A', hot: true },
        { label: 'seen', sub: 'vertices', value: 1 },
      ],
    },
    {
      title: 'Take A, add B and C',
      tag: 'Step',
      body: [
        'Pop A from the front. Its neighbours B and C are new, so each gets `dist = 0 + 1 = 1` and joins the back of the queue.',
        'They form the **first ring**.',
      ],
      lines: [4, 5, 6, 7, 8],
      scene: scene(frames[1]),
      panel: [
        { label: 'u', sub: 'popped', value: 'A', hot: true },
        { label: 'queue', sub: 'front → back', value: 'B C' },
      ],
    },
    {
      title: 'Take B, add D',
      tag: 'Step',
      body: [
        'Pop B. Neighbour A is already seen, so it is skipped. D is new: `dist[D] = 1 + 1 = 2`, and D goes to the back.',
        'C is still ahead of D in the queue, so the whole first ring finishes before the second ring starts.',
      ],
      lines: [4, 5, 6, 7, 8],
      scene: scene(frames[2]),
      panel: [
        { label: 'u', sub: 'popped', value: 'B', hot: true },
        { label: 'queue', sub: 'front → back', value: 'C D' },
      ],
    },
    {
      title: 'Take C, add E',
      tag: 'Step',
      body: [
        'Pop C. A and D are already seen (grey edges). E is new, so `dist[E] = 2` and it joins the queue.',
        'Checking **seen** at the moment of adding is what stops D from being queued twice.',
      ],
      lines: [4, 5, 6, 7, 8],
      scene: scene(frames[3]),
      panel: [
        { label: 'u', sub: 'popped', value: 'C', hot: true },
        { label: 'queue', sub: 'front → back', value: 'D E' },
      ],
    },
    {
      title: 'Take D, add F',
      tag: 'Step',
      body: [
        'Pop D. Its only new neighbour is F, which gets `dist[F] = 2 + 1 = 3`.',
        'Every vertex has now been seen. The rest of the run just empties the queue.',
      ],
      lines: [4, 5, 6, 7, 8],
      scene: scene(frames[4]),
      panel: [
        { label: 'u', sub: 'popped', value: 'D', hot: true },
        { label: 'queue', sub: 'front → back', value: 'E F' },
      ],
    },
    {
      title: 'Drain E and F',
      tag: 'Step',
      body: [
        'Pop E: its neighbours C and F are both seen. Pop F: same story. The queue is now **empty**, so the loop stops.',
      ],
      lines: [3, 4],
      scene: scene({ ...frames[6], cur: null, head: 6, fresh: [] }),
      panel: [
        { label: 'queue', sub: 'front → back', value: 'empty', hot: true },
        { label: 'seen', sub: 'vertices', value: 6 },
      ],
    },
    {
      title: 'Shortest hop counts',
      tag: 'Result',
      body: [
        'The dark edges form a **BFS tree**, and each `dist` is the fewest edges from A: B and C are 1 away, D and E are 2, F is 3.',
        'Every vertex enters the queue once and every edge is checked from both ends, so BFS runs in **O(V + E)** time with O(V) extra space.',
      ],
      lines: [9],
      scene: scene({ ...frames[6], cur: null, head: 6, fresh: [] }, { final: true }),
      panel: [
        { label: 'dist', sub: 'A B C D E F', value: '0 1 1 2 2 3', hot: true },
        { label: 'time', sub: 'each vertex + edge', value: 'O(V+E)' },
      ],
    },
  ],
}
