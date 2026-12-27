// Connected components: repeated search over a 7-vertex graph with three separate pieces.
const POS = { A: [0, -20], B: [190, -30], C: [95, 100], D: [300, -60], E: [420, 30], F: [540, -50], G: [320, 130] }
const EDGES = [['A', 'B'], ['A', 'C'], ['B', 'C'], ['D', 'E'], ['E', 'F']]
const IDS = Object.keys(POS)
const COLOR = { 1: 'dark', 2: 'mint', 3: 'blush' }

// comp: {vertex: id}, cur: vertex being looked at by the outer loop, hot: edges just followed
const frame = ({ comp = {}, cur = null, hot = [], ptr = null }) => {
  const nodes = IDS.map((id) => {
    const [x, y] = POS[id]
    const c = comp[id]
    return {
      id, x, y,
      tone: id === cur ? 'accent' : c ? COLOR[c] : undefined,
      tag: c ? `c=${c}` : undefined, tagTone: id === cur ? 'accent' : 'dark',
    }
  })
  const edges = EDGES.map(([a, b]) => {
    const k = a + b
    let tone
    if (hot.includes(k)) tone = 'accent'
    else if (comp[a] && comp[a] === comp[b]) tone = 'dark'
    return { from: a, to: b, tone }
  })
  const cells = IDS.map((id) => (comp[id] ? { v: comp[id], tone: id === cur ? 'accent' : COLOR[comp[id]] } : { v: '–', tone: 'ghost' }))
  return [
    { type: 'graph', id: 'g', nodes, edges },
    {
      type: 'array', id: 'c', at: [40, 220], title: 'comp', cells, labels: IDS,
      pointers: ptr ? [{ i: IDS.indexOf(ptr), label: 'v', tone: 'accent' }] : [],
    },
  ]
}

export default {
  panelTitle: 'Components',
  code: [
    'count ← 0',
    'for v in V:',
    '    if comp[v] is empty:',
    '        count ← count + 1',
    '        search(v)            // BFS or DFS',
    'search(u):',
    '    comp[u] ← count',
    '    for w in adj[u]: if comp[w] empty: search(w)',
    'connected(u, v): return comp[u] = comp[v]',
  ],
  steps: [
    {
      title: 'Separate islands',
      tag: 'Concept',
      body: [
        'A graph can fall apart into pieces that have no edges between them. Each maximal piece is a **connected component**.',
        'This graph has 7 vertices. We want to label every vertex with the number of its piece.',
      ],
      picture: 'Islands in an archipelago: you can walk anywhere on one island, but not to the next.',
      lines: [1],
      scene: frame({}),
      panel: [
        { label: 'V, E', sub: 'graph size', value: '7, 5' },
        { label: 'count', sub: 'components found', value: 0 },
      ],
    },
    {
      title: 'A starts piece 1',
      tag: 'Step',
      body: [
        'Walk through the vertices in order. A has no label yet, so it must belong to a **new component**: count becomes 1 and we start a search from A.',
      ],
      lines: [2, 3, 4, 5],
      scene: frame({ comp: { A: 1 }, cur: 'A', ptr: 'A' }),
      panel: [
        { label: 'v', sub: 'outer loop', value: 'A', hot: true },
        { label: 'count', sub: 'components found', value: 1 },
      ],
    },
    {
      title: 'Flood piece 1',
      tag: 'Search',
      body: [
        'The search from A reaches B and C, and labels each with 1. It cannot go further: no edge leaves the triangle.',
        'One search colours **exactly one** whole component.',
      ],
      lines: [6, 7, 8],
      scene: frame({ comp: { A: 1, B: 1, C: 1 }, hot: ['AB', 'AC'], ptr: 'A' }),
      panel: [
        { label: 'piece 1', sub: 'vertices', value: 'A B C', hot: true },
        { label: 'count', sub: 'components found', value: 1 },
      ],
    },
    {
      title: 'Skip B and C, start D',
      tag: 'Step',
      body: [
        'Back in the outer loop, B and C already carry a label, so they are skipped.',
        'D has none: it is in a piece we have not seen. Count becomes **2** and a new search starts at D.',
      ],
      lines: [2, 3, 4, 5],
      scene: frame({ comp: { A: 1, B: 1, C: 1, D: 2 }, cur: 'D', ptr: 'D' }),
      panel: [
        { label: 'v', sub: 'outer loop', value: 'D', hot: true },
        { label: 'count', sub: 'components found', value: 2 },
      ],
    },
    {
      title: 'Flood piece 2',
      tag: 'Search',
      body: [
        'From D the search follows D–E and then E–F. Both get label 2. Piece 2 is **D, E, F**.',
      ],
      lines: [6, 7, 8],
      scene: frame({ comp: { A: 1, B: 1, C: 1, D: 2, E: 2, F: 2 }, hot: ['DE', 'EF'], ptr: 'D' }),
      panel: [
        { label: 'piece 2', sub: 'vertices', value: 'D E F', hot: true },
        { label: 'count', sub: 'components found', value: 2 },
      ],
    },
    {
      title: 'G stands alone',
      tag: 'Step',
      body: [
        'E and F are skipped. G has no label, so count becomes **3**. G has no edges at all, so its search ends immediately.',
        'A single vertex with no edges is still a component of its own.',
      ],
      lines: [2, 3, 4, 5],
      scene: frame({ comp: { A: 1, B: 1, C: 1, D: 2, E: 2, F: 2, G: 3 }, cur: 'G', ptr: 'G' }),
      panel: [
        { label: 'v', sub: 'outer loop', value: 'G', hot: true },
        { label: 'count', sub: 'components found', value: 3 },
      ],
    },
    {
      title: 'Are A and F connected?',
      tag: 'Query',
      body: [
        'With the labels stored, connectivity questions are instant. `comp[A] = 1` and `comp[F] = 2` differ, so **no path** joins A and F.',
        'B and C both have label 1, so they are connected.',
      ],
      lines: [9],
      scene: (() => {
        const s = frame({ comp: { A: 1, B: 1, C: 1, D: 2, E: 2, F: 2, G: 3 } })
        s[0].nodes = s[0].nodes.map((n) => (n.id === 'A' || n.id === 'F' ? { ...n, tone: 'accent', tagTone: 'accent' } : n))
        s[1].hot = [0, 5]
        s[1].cells = s[1].cells.map((c, i) => (i === 0 || i === 5 ? { ...c, tone: 'accent' } : c))
        return s
      })(),
      panel: [
        { label: 'comp[A]', sub: 'label', value: 1 },
        { label: 'comp[F]', sub: 'label', value: 2 },
        { label: 'answer', sub: 'same piece?', value: 'no', hot: true },
      ],
    },
    {
      title: 'Three components',
      tag: 'Result',
      body: [
        'The graph has **3 components**: {A, B, C}, {D, E, F} and {G}.',
        'Each vertex is labelled once and each edge followed from both ends, so the whole job is **O(V + E)** time and O(V) space for the labels.',
      ],
      lines: [1, 2, 3, 4, 5],
      scene: frame({ comp: { A: 1, B: 1, C: 1, D: 2, E: 2, F: 2, G: 3 } }),
      panel: [
        { label: 'count', sub: 'components', value: 3, hot: true },
        { label: 'time', sub: 'every vertex + edge', value: 'O(V+E)' },
      ],
    },
  ],
}
