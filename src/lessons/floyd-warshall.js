// Floyd–Warshall on a 4-node directed graph. The matrix frames are computed below, one per intermediate k.
const V = ['A', 'B', 'C', 'D']
const POS = { A: [0, 0], B: [170, 0], C: [170, 170], D: [0, 170] }
const EDGES = [['A', 'B', 3], ['B', 'A', 8], ['A', 'D', 7], ['D', 'A', 2], ['B', 'C', 2], ['C', 'D', 1], ['C', 'A', 5]]
const BEND = { AB: 16, BA: 16, AD: 16, DA: 16 }
const INF = Infinity

// frames[0] = direct edges only; frames[k + 1] = after allowing V[k] as a stop. changed[k] = cells improved.
const frames = [], changed = []
{
  const D = V.map((_, i) => V.map((_, j) => (i === j ? 0 : INF)))
  EDGES.forEach(([a, b, w]) => { D[V.indexOf(a)][V.indexOf(b)] = w })
  frames.push(D.map((r) => [...r]))
  for (let k = 0; k < V.length; k++) {
    const ch = []
    for (let i = 0; i < V.length; i++)
      for (let j = 0; j < V.length; j++)
        if (D[i][k] + D[k][j] < D[i][j]) { D[i][j] = D[i][k] + D[k][j]; ch.push([i, j]) }
    frames.push(D.map((r) => [...r]))
    changed.push(ch)
  }
}
const show = (x) => (x === INF ? '∞' : String(x))

function scene({ f = 0, k = -1, blank = false, hotEdges = [], pick = null }) {
  const M = frames[f]
  const hit = new Set(k >= 0 ? changed[k].map(([i, j]) => `${i},${j}`) : [])
  const rows = M.map((row, i) =>
    row.map((x, j) => {
      if (i === j) return { v: 0, tone: 'dim' }
      if (blank) return { v: '', tone: 'ghost' }
      if (hit.has(`${i},${j}`) || (pick && pick[0] === i && pick[1] === j)) return { v: show(x), tone: 'accent' }
      if (i === k || j === k) return { v: show(x), tone: 'blush' }
      return { v: show(x), tone: x === INF ? 'ghost' : 'stone' }
    }),
  )
  const nodes = V.map((id, i) => ({ id, x: POS[id][0], y: POS[id][1], tone: i === k ? 'accent' : k >= 0 && i < k ? 'dark' : 'stone' }))
  const edges = EDGES.map(([a, b, w]) => ({ from: a, to: b, w, bend: BEND[a + b] || 0, tone: hotEdges.includes(a + b) ? 'accent' : undefined }))
  return [
    { type: 'graph', id: 'g', directed: true, nodes, edges },
    { type: 'grid', id: 'm', at: [420, -20], cell: 38, rows, rowLabels: V.map((v) => v + '→'), colLabels: V.map((v) => '→' + v), title: 'dist' },
  ]
}

const step = (k) => changed[k].map(([i, j]) => `${V[i]}→${V[j]}`)

export default {
  panelTitle: 'Distance matrix',
  code: [
    'floydWarshall(G):',
    '    dist[i][j] ← w(i, j) if edge, 0 if i = j, else ∞',
    '    for k in V:                 // allow k as a stop',
    '        for i in V:',
    '            for j in V:',
    '                if dist[i][k] + dist[k][j] < dist[i][j]:',
    '                    dist[i][j] ← dist[i][k] + dist[k][j]',
    '    return dist',
  ],
  steps: [
    {
      title: 'Every pair at once',
      tag: 'Concept',
      body: [
        'Sometimes we want the shortest distance between **every pair** of nodes, not just from one source. With 4 nodes that is a 4 × 4 table: row = from, column = to.',
        'Floyd–Warshall fills the table with three nested loops and no queue at all.',
      ],
      picture: 'A road atlas with a mileage chart between every pair of towns.',
      lines: [1],
      scene: scene({ blank: true }),
      panel: [
        { label: 'nodes', sub: 'A to D', value: 4 },
        { label: 'pairs', sub: 'table cells', value: 16, hot: true },
      ],
    },
    {
      title: 'Start with direct edges',
      tag: 'Setup',
      body: [
        'Fill each cell with the weight of the direct edge, 0 on the diagonal, and ∞ where there is no edge. For example A→B is 3, but B→D has no edge, so it is ∞.',
        'Labels `A→` along the left edge mark the "from" rows; `→A` along the right edge mark the "to" columns. Right now each cell answers: "best route with **no stops** in between".',
      ],
      lines: [2],
      scene: scene({ f: 0 }),
      panel: [
        { label: 'A→B', sub: 'direct edge', value: 3 },
        { label: 'B→D', sub: 'no edge', value: '∞', hot: true },
        { label: 'stops', sub: 'allowed so far', value: 'none' },
      ],
    },
    {
      title: 'k = A: allow stops at A',
      tag: 'Pivot',
      body: [
        'Now routes may pass through A. For each pair, compare the current value with **dist[i][A] + dist[A][j]** (row and column A are shaded).',
        'Three cells improve: B→D = 8 + 7 = 15, C→B = 5 + 3 = 8, and D→B = 2 + 3 = 5.',
      ],
      lines: [3, 6, 7],
      scene: scene({ f: 1, k: 0 }),
      panel: [
        { label: 'k', sub: 'new stop', value: 'A', hot: true },
        { label: 'improved', sub: step(0).join(', '), value: changed[0].length },
        { label: 'D→B', sub: 'D→A→B', value: 5 },
      ],
    },
    {
      title: 'k = B: stops at A or B',
      tag: 'Pivot',
      body: [
        'Next, B may also be a stop. Each check reuses the table, so a route through B can already include a stop at A.',
        'A→C becomes 3 + 2 = **5** and D→C becomes 5 + 2 = 7 (that is D→A→B→C).',
      ],
      lines: [3, 6, 7],
      scene: scene({ f: 2, k: 1 }),
      panel: [
        { label: 'k', sub: 'new stop', value: 'B', hot: true },
        { label: 'improved', sub: step(1).join(', '), value: changed[1].length },
        { label: 'D→C', sub: 'D→A→B→C', value: 7 },
      ],
    },
    {
      title: 'k = C: three more cells',
      tag: 'Pivot',
      body: [
        'With C allowed, A→D drops from 7 to 5 + 1 = **6**, B→A drops from 8 to 2 + 5 = 7, and B→D drops from 15 to 2 + 1 = 3.',
        'Values only ever go down. A cell changes only when the new stop gives a genuinely shorter route.',
      ],
      lines: [3, 6, 7],
      scene: scene({ f: 3, k: 2 }),
      panel: [
        { label: 'k', sub: 'new stop', value: 'C', hot: true },
        { label: 'improved', sub: step(2).join(', '), value: changed[2].length },
        { label: 'B→D', sub: 'was 15', value: 3 },
      ],
    },
    {
      title: 'k = D: the last pivot',
      tag: 'Pivot',
      body: [
        'Finally D may be a stop. B→A becomes 3 + 2 = **5**, C→A becomes 1 + 2 = 3, and C→B becomes 3 + 3 = 6.',
        'After the last k, every cell holds the shortest distance using any stops at all.',
      ],
      lines: [3, 6, 7],
      scene: scene({ f: 4, k: 3 }),
      panel: [
        { label: 'k', sub: 'new stop', value: 'D', hot: true },
        { label: 'improved', sub: step(3).join(', '), value: changed[3].length },
        { label: 'B→A', sub: 'B→C→D→A', value: 5 },
      ],
    },
    {
      title: 'Read any pair off the table',
      tag: 'Result',
      body: [
        'Every answer is now one lookup. B→A is 5 along B→C→D→A, which beats the direct edge of weight 8.',
        'Three nested loops over V nodes give **O(V³)** time and O(V²) space for the table. It also handles negative edges, as long as there is no negative cycle.',
      ],
      lines: [8],
      scene: scene({ f: 4, hotEdges: ['BC', 'CD', 'DA'], pick: [1, 0] }),
      panel: [
        { label: 'B→A', sub: 'B→C→D→A', value: 5, hot: true },
        { label: 'time', sub: 'three loops', value: 'O(V³)' },
        { label: 'space', sub: 'the table', value: 'O(V²)' },
      ],
    },
  ],
}
