// Kruskal's algorithm on a 6-node weighted graph, with union-find deciding "would this make a cycle?".
const POS = { A: [0, 100], B: [170, 0], C: [170, 210], D: [340, 0], E: [340, 210], F: [510, 100] }
const EDGES = [['A', 'B', 4], ['A', 'C', 3], ['B', 'C', 1], ['B', 'D', 6], ['C', 'E', 5], ['D', 'E', 2], ['C', 'D', 7], ['D', 'F', 8], ['E', 'F', 9]]
const SORTED = [...EDGES].sort((a, b) => a[2] - b[2])
const name = ([a, b]) => a + b

// Replay Kruskal (union by size) and record the state after each examined edge.
const frames = [] // frames[i] = { taken:Set, rejected:Set, root:{node:rep}, size, total }
{
  const parent = {}, size = {}
  Object.keys(POS).forEach((v) => { parent[v] = v; size[v] = 1 })
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])))
  const taken = new Set(), rejected = new Set()
  let total = 0
  for (const e of SORTED) {
    if (taken.size === 5) break
    let ra = find(e[0]), rb = find(e[1])
    if (ra === rb) rejected.add(name(e))
    else {
      if (size[ra] < size[rb]) [ra, rb] = [rb, ra]
      parent[rb] = ra; size[ra] += size[rb]
      taken.add(name(e)); total += e[2]
    }
    const root = {}
    Object.keys(POS).forEach((v) => { root[v] = find(v) })
    frames.push({ taken: new Set(taken), rejected: new Set(rejected), root, size: { ...size }, total })
  }
}

// upto: how many sorted edges have been examined; cur: indices (in SORTED) highlighted now
function scene({ upto = 0, cur = [], sorted = true, done = false }) {
  const f = upto ? frames[upto - 1] : { taken: new Set(), rejected: new Set(), root: {}, size: {} }
  const curNames = cur.map((i) => name(SORTED[i]))
  const curNodes = new Set(cur.flatMap((i) => SORTED[i].slice(0, 2)))
  const groupSize = (v) => (f.root[v] ? f.size[f.root[v]] : 1)
  const nodes = Object.entries(POS).map(([id, [x, y]]) => ({
    id, x, y,
    tone: done ? 'dark' : curNodes.has(id) ? 'accent' : groupSize(id) > 1 ? 'blush' : 'stone',
    tag: !done && groupSize(id) > 1 ? 'set ' + f.root[id] : undefined,
    tagTone: curNodes.has(id) ? 'accent' : 'dark',
  }))
  const edges = EDGES.map((e) => {
    const k = name(e)
    const tone = curNames.includes(k) ? 'accent' : f.taken.has(k) ? 'dark' : f.rejected.has(k) || done ? 'dim' : undefined
    return { from: e[0], to: e[1], w: e[2], tone }
  })
  const list = sorted ? SORTED : EDGES
  const tones = {}
  if (sorted)
    SORTED.forEach((e, i) => {
      const k = name(e)
      if (cur.includes(i)) tones[i] = 'accent'
      else if (f.taken.has(k)) tones[i] = 'dark'
      else if (f.rejected.has(k) || (done && i >= upto)) tones[i] = 'dim'
    })
  return [
    { type: 'graph', id: 'g', nodes, edges },
    { type: 'array', id: 'list', at: [-20, 360], title: 'edges', cells: list.map((e) => e[2]), labels: list.map(name), tones },
  ]
}

export default {
  panelTitle: 'Kruskal',
  code: [
    'kruskal(G):',
    '    sort edges by weight, smallest first',
    '    make(v) for every node v            // union-find',
    '    tree ← []',
    '    for (u, v, w) in sorted edges:',
    '        if find(u) ≠ find(v):           // different groups',
    '            union(u, v)',
    '            tree.add((u, v, w))',
    '        // else: same group, edge would close a cycle',
    '        if size(tree) = V − 1: break',
    '    return tree',
  ],
  steps: [
    {
      title: 'Connect everything cheaply',
      tag: 'Concept',
      body: [
        'A **spanning tree** picks edges that connect all nodes with no loops; with 6 nodes that is always exactly 5 edges. The minimum one has the smallest total weight.',
        'This graph has 9 edges. Which 5 should we keep?',
      ],
      picture: 'Laying cable between six villages: every village must be linked, and cable costs money.',
      lines: [1],
      scene: scene({ sorted: false }),
      panel: [
        { label: 'V', sub: 'nodes', value: 6 },
        { label: 'E', sub: 'edges', value: 9 },
        { label: 'need', sub: 'V − 1 edges', value: 5, hot: true },
      ],
    },
    {
      title: 'Sort the edges',
      tag: 'Setup',
      body: [
        '**Kruskal\'s** idea is greedy: look at edges from cheapest to most expensive, and keep each one unless it would close a loop.',
        'So first sort them: 1, 2, 3, 4, 5, 6, 7, 8, 9. Every node starts in its own union-find group.',
      ],
      lines: [2, 3, 4],
      scene: scene({}),
      panel: [
        { label: 'cheapest', sub: 'B–C', value: 1 },
        { label: 'groups', sub: 'one per node', value: 6, hot: true },
      ],
    },
    {
      title: 'Take 1 and 2',
      tag: 'Take',
      body: [
        'B–C (1): B and C are in different groups, so keep it and **union** them. D–E (2): also different groups, keep it.',
        'Tags show each node\'s group, named by its union-find root.',
      ],
      lines: [5, 6, 7, 8],
      scene: scene({ upto: 2, cur: [0, 1] }),
      panel: [
        { label: 'kept', sub: 'B–C, D–E', value: 2 },
        { label: 'total', sub: '1 + 2', value: 3, hot: true },
        { label: 'groups', sub: 'left', value: 4 },
      ],
    },
    {
      title: 'Take 3: A joins',
      tag: 'Take',
      body: [
        'A–C (3): find(A) = A and find(C) = B differ, so keep it. A joins group B, which now holds A, B and C.',
      ],
      lines: [5, 6, 7, 8],
      scene: scene({ upto: 3, cur: [2] }),
      panel: [
        { label: 'find(A)', sub: 'alone', value: 'A' },
        { label: 'find(C)', sub: 'root', value: 'B' },
        { label: 'total', sub: '3 + 3', value: 6, hot: true },
      ],
    },
    {
      title: 'Skip 4: it closes a loop',
      tag: 'Reject',
      body: [
        'A–B (4): find(A) = B and find(B) = B. Same group, so A and B are **already connected** through C.',
        'Adding this edge would make the loop A–B–C, so we skip it.',
      ],
      lines: [5, 6, 9],
      scene: scene({ upto: 4, cur: [3] }),
      panel: [
        { label: 'find(A)', sub: 'root', value: 'B' },
        { label: 'find(B)', sub: 'root', value: 'B', hot: true },
        { label: 'total', sub: 'unchanged', value: 6 },
      ],
    },
    {
      title: 'Take 5: two groups merge',
      tag: 'Take',
      body: [
        'C–E (5): C is in group B and E is in group D. Different, so keep it. The two groups **merge** into one group of five.',
        'Union by size puts the smaller root D under B, so every tag now reads B.',
      ],
      lines: [5, 6, 7, 8],
      scene: scene({ upto: 5, cur: [4] }),
      panel: [
        { label: 'find(C)', sub: 'root', value: 'B' },
        { label: 'find(E)', sub: 'root', value: 'D' },
        { label: 'total', sub: '6 + 5', value: 11, hot: true },
      ],
    },
    {
      title: 'Skip 6 and 7',
      tag: 'Reject',
      body: [
        'B–D (6) and C–D (7) both join two nodes that are already in group B, so each would close a loop. Skip both.',
        'Cheap rejections like these are why a fast **find** matters.',
      ],
      lines: [5, 6, 9],
      scene: scene({ upto: 7, cur: [5, 6] }),
      panel: [
        { label: 'skipped', sub: 'B–D, C–D', value: 2, hot: true },
        { label: 'total', sub: 'unchanged', value: 11 },
      ],
    },
    {
      title: 'Take 8, tree complete',
      tag: 'Result',
      body: [
        'D–F (8) brings F in. That is 5 edges for 6 nodes, so we stop; E–F (9) is never needed. Total weight: 1 + 2 + 3 + 5 + 8 = **19**.',
        'Sorting dominates, so Kruskal runs in **O(E log E)** time; the union-find checks are almost free. Space is O(V + E).',
      ],
      lines: [10, 11],
      scene: scene({ upto: 8, done: true }),
      panel: [
        { label: 'edges', sub: 'V − 1', value: 5 },
        { label: 'weight', sub: 'minimum total', value: 19, hot: true },
        { label: 'time', sub: 'sorting', value: 'O(E log E)' },
      ],
    },
  ],
}
