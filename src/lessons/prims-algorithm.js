// Prim's algorithm from A on a 6-node weighted graph. The trace is replayed below so tags always match.
const POS = { A: [0, 100], B: [170, 0], C: [170, 210], D: [340, 0], E: [340, 210], F: [510, 100] }
const EDGES = [['A', 'B', 4], ['A', 'C', 3], ['B', 'C', 1], ['B', 'D', 6], ['C', 'E', 5], ['D', 'E', 2], ['C', 'D', 7], ['D', 'F', 8], ['E', 'F', 9]]
const key2 = (a, b) => [a, b].sort().join('')

// frames[i]: state right after the i-th node joined the tree.
const frames = []
{
  const inTree = new Set(), key = {}, via = {}, treeEdges = []
  let next = 'A', total = 0
  key.A = 0
  while (next) {
    inTree.add(next)
    if (via[next]) { treeEdges.push(key2(next, via[next])); total += key[next] }
    for (const [a, b, w] of EDGES) {
      const [u, v] = a === next ? [a, b] : b === next ? [b, a] : [null, null]
      if (u && !inTree.has(v) && (key[v] === undefined || w < key[v])) { key[v] = w; via[v] = u }
    }
    frames.push({ added: next, edge: via[next] ? key2(next, via[next]) : null, inTree: new Set(inTree), treeEdges: [...treeEdges], key: { ...key }, via: { ...via }, total })
    next = Object.keys(key).filter((v) => !inTree.has(v)).sort((x, y) => key[x] - key[y])[0]
  }
}

function scene(i, { done = false, plain = false } = {}) {
  const f = plain ? null : frames[i]
  const nodes = Object.entries(POS).map(([id, [x, y]]) => {
    if (!f) return { id, x, y, tone: id === 'A' ? 'accent' : 'stone' }
    const inT = f.inTree.has(id)
    const fringe = !inT && f.key[id] !== undefined
    return {
      id, x, y,
      tone: done ? 'dark' : id === f.added ? 'accent' : inT ? 'dark' : fringe ? 'blush' : 'stone',
      tag: fringe ? String(f.key[id]) : undefined,
    }
  })
  const edges = EDGES.map(([a, b, w]) => {
    if (!f) return { from: a, to: b, w }
    const k = key2(a, b)
    const both = f.inTree.has(a) && f.inTree.has(b)
    const best = (!f.inTree.has(a) && f.via[a] === b) || (!f.inTree.has(b) && f.via[b] === a)
    const tone = k === f.edge && !done ? 'accent' : f.treeEdges.includes(k) ? 'dark' : both ? 'dim' : best ? undefined : f.inTree.has(a) || f.inTree.has(b) ? 'ghost' : undefined
    return { from: a, to: b, w, tone }
  })
  return [{ type: 'graph', id: 'g', nodes, edges }]
}

const F = frames
export default {
  panelTitle: 'Prim',
  code: [
    'prim(G, start):',
    '    key[v] ← ∞ for every v;  key[start] ← 0',
    '    pq ← all nodes by key',
    '    while pq not empty:',
    '        u ← pq.popMin()               // cheapest link',
    '        add u (and its link edge) to the tree',
    '        for (v, w) in G[u]:',
    '            if v not in tree and w < key[v]:',
    '                key[v] ← w,  via[v] ← u',
    '    return tree',
  ],
  steps: [
    {
      title: 'Grow one tree',
      tag: 'Concept',
      body: [
        '**Prim\'s algorithm** builds a minimum spanning tree by growing a single tree outward from one start node.',
        'At every step it adds the cheapest edge that leaves the tree, joining one new node. We will start at A.',
      ],
      picture: 'Spreading a road network outward from the capital, always paving the cheapest road to a new town.',
      lines: [1],
      scene: scene(0, { plain: true }),
      panel: [
        { label: 'V', sub: 'nodes', value: 6 },
        { label: 'E', sub: 'edges', value: 9 },
        { label: 'start', sub: 'root of the tree', value: 'A', hot: true },
      ],
    },
    {
      title: 'Start at A',
      tag: 'Setup',
      body: [
        'A is in the tree. Every outside node keeps a **key**: the cheapest edge found so far linking it to the tree. The tags show the keys.',
        'B can link for 4 and C for 3. D, E and F have no link yet.',
      ],
      lines: [2, 3, 7, 8, 9],
      scene: scene(0),
      panel: [
        { label: 'key[B]', sub: 'via A', value: F[0].key.B },
        { label: 'key[C]', sub: 'via A', value: F[0].key.C, hot: true },
        { label: 'tree', sub: 'weight', value: 0 },
      ],
    },
    {
      title: 'Add C for 3',
      tag: 'Grow',
      body: [
        'The smallest key is C\'s (3), so edge A–C joins the tree. Then C\'s neighbours update their keys.',
        'B drops from 4 to **1**, because C–B is cheaper than A–B. E gets 5 and D gets 7. The faded dashed edge A–B is now a worse option for B.',
      ],
      lines: [5, 6, 7, 8, 9],
      scene: scene(1),
      panel: [
        { label: 'added', sub: 'via A–C', value: 'C', hot: true },
        { label: 'key[B]', sub: 'was 4', value: F[1].key.B },
        { label: 'tree', sub: 'weight', value: F[1].total },
      ],
    },
    {
      title: 'Add B for 1',
      tag: 'Grow',
      body: [
        'B has the smallest key (1), so C–B joins. Now A–B connects two tree nodes, so it can never be used (it would close a loop).',
        'From B, D can link for 6, which beats its old key of 7.',
      ],
      lines: [5, 6, 7, 8, 9],
      scene: scene(2),
      panel: [
        { label: 'added', sub: 'via C–B', value: 'B', hot: true },
        { label: 'key[D]', sub: 'was 7', value: F[2].key.D },
        { label: 'tree', sub: '3 + 1', value: F[2].total },
      ],
    },
    {
      title: 'Add E for 5',
      tag: 'Grow',
      body: [
        'Keys now: E = 5, D = 6. E is cheaper, so C–E joins.',
        'E brings good news for D: D–E costs only **2**. F gets its first key, 9.',
      ],
      lines: [5, 6, 7, 8, 9],
      scene: scene(3),
      panel: [
        { label: 'added', sub: 'via C–E', value: 'E', hot: true },
        { label: 'key[D]', sub: 'was 6', value: F[3].key.D },
        { label: 'tree', sub: '4 + 5', value: F[3].total },
      ],
    },
    {
      title: 'Add D for 2',
      tag: 'Grow',
      body: [
        'D (2) beats F (9), so E–D joins. B–D and C–D now both sit inside the tree and are ruled out.',
        'From D, F can link for 8, better than 9 via E.',
      ],
      lines: [5, 6, 7, 8, 9],
      scene: scene(4),
      panel: [
        { label: 'added', sub: 'via E–D', value: 'D', hot: true },
        { label: 'key[F]', sub: 'was 9', value: F[4].key.F },
        { label: 'tree', sub: '9 + 2', value: F[4].total },
      ],
    },
    {
      title: 'Add F, tree complete',
      tag: 'Result',
      body: [
        'Finally D–F (8) brings in F. All 6 nodes are joined by 5 edges with total weight 3 + 1 + 5 + 2 + 8 = **19**, the same total Kruskal finds on this graph.',
        'With a binary heap Prim runs in **O(E log V)** time and O(V) extra space. It shines on dense graphs, where an array-based version runs in O(V²).',
      ],
      lines: [10],
      scene: scene(5, { done: true }),
      panel: [
        { label: 'edges', sub: 'V − 1', value: 5 },
        { label: 'weight', sub: 'minimum total', value: F[5].total, hot: true },
        { label: 'time', sub: 'binary heap', value: 'O(E log V)' },
      ],
    },
  ],
}
