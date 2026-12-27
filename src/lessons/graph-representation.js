// Graph representation: one small undirected graph shown as a picture, a matrix and adjacency lists.
const POS = { 0: [0, 0], 1: [130, -50], 2: [110, 90], 3: [260, 20], 4: [380, -30] }
const EDGES = [[0, 1], [0, 2], [1, 2], [1, 3], [3, 4]]
const N = 5
const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`)

// nodes: {id: tone}, edges: {'a-b': tone}, tags: {id: text}
const G = ({ nodes = {}, edges = {}, tags = {}, tagTones = {} } = {}) => ({
  type: 'graph', id: 'g', title: 'graph',
  titleAt: [190, -110],
  nodes: Object.entries(POS).map(([id, [x, y]]) => ({
    id, x, y, tone: nodes[id], tag: tags[id], tagTone: tagTones[id],
  })),
  edges: EDGES.map(([a, b]) => ({ from: String(a), to: String(b), tone: edges[key(a, b)] })),
})

const has = (a, b) => EDGES.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
const matrixRows = (fn = () => undefined) =>
  Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => {
    const v = has(r, c) ? 1 : 0
    const t = fn(r, c, v)
    return t ? { v, tone: t } : v
  }))
const M = (extra = {}) => ({
  type: 'grid', id: 'm', at: [640, -50], title: 'matrix',
  rows: matrixRows(), colLabels: ['0', '1', '2', '3', '4'], rowLabels: ['0', '1', '2', '3', '4'], ...extra,
})

const ADJ = Array.from({ length: N }, (_, v) => EDGES.flatMap(([a, b]) => (a === v ? [b] : b === v ? [a] : [])).sort())
const LST = (extra = {}) => ({
  type: 'buckets', id: 'l', at: [590, -60], buckets: ADJ, slotText: ['0', '1', '2', '3', '4'], labels: ['', '', '', '', ''], title: 'adj', ...extra,
})

export default {
  panelTitle: 'Graph',
  code: [
    'V ← {0, 1, 2, 3, 4}',
    'E ← {0–1, 0–2, 1–2, 1–3, 3–4}',
    '// adjacency matrix: n × n table of 0/1',
    'M[u][v] ← 1 for each edge u–v (and M[v][u])',
    'isEdge(u, v): return M[u][v] = 1',
    '// adjacency list: one neighbour list per vertex',
    'adj[u].append(v), adj[v].append(u) for each edge',
    'for w in adj[u]: visit(w)',
  ],
  steps: [
    {
      title: 'Dots and lines',
      tag: 'Concept',
      body: [
        'A **graph** is a set of vertices (the dots) joined by edges (the lines). Here we have 5 vertices, numbered 0 to 4, and 5 edges.',
        'The edges have no arrows, so this graph is **undirected**: 0–1 means you can go from 0 to 1 and back.',
      ],
      picture: 'Towns on a map with roads between some of them.',
      lines: [1, 2],
      scene: [G()],
      panel: [
        { label: 'V', sub: 'vertices', value: 5 },
        { label: 'E', sub: 'edges', value: 5 },
      ],
    },
    {
      title: 'Neighbours and degree',
      tag: 'Concept',
      body: [
        'Two vertices joined by an edge are **neighbours**. Vertex 1 touches 0, 2 and 3.',
        'The number of edges at a vertex is its **degree**, so vertex 1 has degree 3. A computer needs a way to store exactly this kind of fact.',
      ],
      lines: [2],
      scene: [G({
        nodes: { 1: 'accent', 0: 'blush', 2: 'blush', 3: 'blush' },
        edges: { '0-1': 'accent', '1-2': 'accent', '1-3': 'accent' },
        tags: { 1: 'deg 3' }, tagTones: { 1: 'accent' },
      })],
      panel: [
        { label: 'vertex', sub: 'looking at', value: 1, hot: true },
        { label: 'degree', sub: 'edges touching it', value: 3 },
      ],
    },
    {
      title: 'Adjacency matrix',
      tag: 'Matrix',
      body: [
        'The first way: a 5 × 5 **adjacency matrix**. Row u, column v holds 1 if there is an edge u–v, otherwise 0.',
        'Because the graph is undirected, every edge is written twice, so the table is a mirror image across its diagonal.',
      ],
      lines: [3, 4],
      scene: [G(), M()],
      panel: [
        { label: 'cells', sub: '5 × 5', value: 25 },
        { label: 'ones', sub: '2 per edge', value: 10 },
      ],
    },
    {
      title: 'Is 1–3 an edge?',
      tag: 'Lookup',
      body: [
        'To ask "are 1 and 3 joined?", read `M[1][3]` directly. It holds 1, so yes. The mirror cell `M[3][1]` agrees.',
        'That check is a single read: **O(1)**, which is the matrix\'s big strength.',
      ],
      lines: [5],
      scene: [
        G({ nodes: { 1: 'accent', 3: 'accent' }, edges: { '1-3': 'accent' } }),
        M({ tones: { '1,3': 'accent', '3,1': 'blush' }, marks: [{ r: 1, c: 3, label: 'M[1][3]', tone: 'accent' }] }),
      ],
      panel: [
        { label: 'M[1][3]', sub: 'edge 1–3?', value: 1, hot: true },
        { label: 'cost', sub: 'one read', value: 'O(1)' },
      ],
    },
    {
      title: 'Mostly zeros',
      tag: 'Cost',
      body: [
        'The matrix always uses **n²** cells, here 25, even though only 10 of them hold a 1.',
        'Listing the neighbours of one vertex also means scanning its whole row of n cells. For big, sparse graphs that is a lot of wasted space and time.',
      ],
      lines: [3],
      scene: [
        G(),
        M({ rows: matrixRows((r, c, v) => (v ? 'dark' : 'dim')) }),
      ],
      panel: [
        { label: 'zeros', sub: 'wasted cells', value: 15, hot: true },
        { label: 'space', sub: 'always', value: 'O(V²)' },
      ],
    },
    {
      title: 'Adjacency list',
      tag: 'List',
      body: [
        'The second way: each vertex keeps a short **adjacency list** of just its neighbours. Vertex 0 stores [1, 2], vertex 4 stores [3].',
        'Each edge still appears twice, once in each endpoint\'s list, so there are 10 entries in total.',
      ],
      lines: [6, 7],
      scene: [G(), LST()],
      panel: [
        { label: 'lists', sub: 'one per vertex', value: 5 },
        { label: 'entries', sub: '2 per edge', value: 10 },
      ],
    },
    {
      title: 'Walk the neighbours',
      tag: 'Lookup',
      body: [
        'To visit every neighbour of vertex 1, walk its list: 0, 2, 3. That takes time proportional to its **degree**, 3 steps, not n.',
        'Graph algorithms do this constantly, which is why lists are the usual choice.',
      ],
      lines: [8],
      scene: [
        G({ nodes: { 1: 'accent', 0: 'blush', 2: 'blush', 3: 'blush' }, edges: { '0-1': 'accent', '1-2': 'accent', '1-3': 'accent' } }),
        LST({ hot: [1], buckets: ADJ.map((ch, i) => (i === 1 ? ch.map((v) => ({ v, tone: 'blush' })) : ch)) }),
      ],
      panel: [
        { label: 'adj[1]', sub: 'neighbours', value: '0,2,3', hot: true },
        { label: 'steps', sub: 'degree of 1', value: 3 },
      ],
    },
    {
      title: 'Which one to pick',
      tag: 'Result',
      body: [
        'Matrix: **O(V²)** space, O(1) edge check. List: **O(V + E)** space, neighbours in O(degree), but an edge check may scan a list.',
        'Most real graphs are sparse, so the rest of this chapter uses adjacency lists.',
      ],
      lines: [4, 7],
      scene: [G({ nodes: { 0: 'dark', 1: 'dark', 2: 'dark', 3: 'dark', 4: 'dark' }, edges: Object.fromEntries(EDGES.map(([a, b]) => [key(a, b), 'dark'])) }), LST()],
      panel: [
        { label: 'matrix', sub: 'space', value: 'V²' },
        { label: 'list', sub: 'space', value: 'V+E', hot: true },
      ],
    },
  ],
}
