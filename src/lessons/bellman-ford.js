// Bellman–Ford on a small directed graph with one negative edge (B→A = −3).
const POS = { S: [0, 100], A: [170, 0], B: [170, 210], C: [340, 0], D: [440, 210] }
// the order edges are scanned in every round
const ORDER = [['A', 'C', 3], ['C', 'D', 2], ['S', 'A', 5], ['S', 'B', 4], ['B', 'A', -3], ['B', 'C', 6]]
const EXTRA = ['D', 'B', -5] // only used in the negative-cycle step
const INF = '∞'
const fmt = (w) => (w < 0 ? '−' + -w : String(w))

// dist: labels per node, hot: edges improved now ('SA'), skip: edges scanned with no effect,
// cur: nodes just lowered, cycle: include the extra edge
function scene({ dist = {}, hot = [], skip = [], cur = [], cycle = false, cycleEdges = [], done = false }) {
  const order = cycle ? [...ORDER, EXTRA] : ORDER
  const nodes = Object.entries(POS).map(([id, [x, y]]) => {
    const d = dist[id] === undefined ? INF : fmt(dist[id])
    const tone = done ? 'mint' : cur.includes(id) ? 'accent' : id === 'S' ? 'dark' : d !== INF ? 'blush' : 'stone'
    return { id, x, y, tone, tag: d, tagTone: cur.includes(id) ? 'accent' : d === INF ? 'quiet' : 'dark' }
  })
  const edges = order.map(([a, b, w]) => {
    const k = a + b
    const tone = hot.includes(k) || cycleEdges.includes(k) ? 'accent' : skip.includes(k) ? 'dim' : undefined
    return { from: a, to: b, w: fmt(w), tone }
  })
  const tones = {}
  order.forEach(([a, b], i) => {
    const k = a + b
    if (hot.includes(k) || cycleEdges.includes(k)) tones[i] = 'accent'
    else if (skip.includes(k)) tones[i] = 'dim'
  })
  return [
    { type: 'graph', id: 'g', directed: true, nodes, edges },
    { type: 'array', id: 'order', at: [0, 360], title: 'edges', cells: order.map(([a, b]) => `${a}→${b}`), labels: order.map(([, , w]) => fmt(w)), tones },
  ]
}

const ALL = ORDER.map(([a, b]) => a + b)
const FINAL = { S: 0, A: 1, B: 4, C: 4, D: 6 }

export default {
  panelTitle: 'Bellman–Ford',
  code: [
    'bellmanFord(G, s):',
    '    dist[v] ← ∞ for every v;  dist[s] ← 0',
    '    repeat V − 1 times:',
    '        for (u, v, w) in edges:',
    '            if dist[u] + w < dist[v]:',
    '                dist[v] ← dist[u] + w',
    '    for (u, v, w) in edges:          // one extra pass',
    '        if dist[u] + w < dist[v]:',
    '            return "negative cycle"',
    '    return dist',
  ],
  steps: [
    {
      title: 'Shortest paths with debts',
      tag: 'Concept',
      body: [
        'Some edges here can be **negative**: taking B→A gives back 3. Dijkstra breaks on this, because it locks in a node before a cheaper detour through a negative edge shows up.',
        'Bellman–Ford is slower but simpler: it keeps re-checking every edge until nothing can improve.',
      ],
      picture: 'A road trip where one toll road actually pays you to drive it.',
      lines: [1],
      scene: scene({}),
      panel: [
        { label: 'V', sub: 'nodes', value: 5 },
        { label: 'E', sub: 'directed edges', value: 6 },
        { label: 'B→A', sub: 'negative edge', value: '−3', hot: true },
      ],
    },
    {
      title: 'Start: S is 0',
      tag: 'Setup',
      body: [
        'The source S starts at 0 and every other node at ∞. The edges are kept in a plain list and always scanned in the same order, shown along the bottom.',
        'One full scan of that list is a **round**. We will run V − 1 = 4 rounds.',
      ],
      lines: [2],
      scene: scene({ dist: { S: 0 } }),
      panel: [
        { label: 'dist[S]', sub: 'source', value: 0, hot: true },
        { label: 'rounds', sub: 'V − 1', value: 4 },
      ],
    },
    {
      title: 'Round 1: first four edges',
      tag: 'Relax',
      body: [
        'A→C and C→D start from nodes that are still ∞, so they do nothing yet.',
        'S→A gives A = 0 + 5 = **5**, and S→B gives B = 0 + 4 = 4. Each check is a **relaxation**: keep the new distance only if it is smaller.',
      ],
      lines: [3, 4, 5, 6],
      scene: scene({ dist: { S: 0, A: 5, B: 4 }, hot: ['SA', 'SB'], skip: ['AC', 'CD'], cur: ['A', 'B'] }),
      panel: [
        { label: 'round', sub: 'of 4', value: 1 },
        { label: 'dist[A]', sub: '0 + 5', value: 5, hot: true },
        { label: 'dist[B]', sub: '0 + 4', value: 4, hot: true },
      ],
    },
    {
      title: 'Round 1: the negative edge',
      tag: 'Relax',
      body: [
        'B→A: 4 + (−3) = **1**, which beats 5. Going the long way round through B is cheaper thanks to the negative edge.',
        'B→C gives C = 4 + 6 = 10. Round 1 ends with A = 1, B = 4, C = 10, D still ∞.',
      ],
      lines: [4, 5, 6],
      scene: scene({ dist: { S: 0, A: 1, B: 4, C: 10 }, hot: ['BA', 'BC'], skip: ['AC', 'CD', 'SA', 'SB'], cur: ['A', 'C'] }),
      panel: [
        { label: 'dist[A]', sub: 'was 5', value: 1, hot: true },
        { label: 'dist[C]', sub: '4 + 6', value: 10 },
      ],
    },
    {
      title: 'Round 2: news travels on',
      tag: 'Relax',
      body: [
        'The scan restarts at the top. A→C now sees A = 1, so C drops to 1 + 3 = **4**. Then C→D gives D = 4 + 2 = 6.',
        'The rest of the list changes nothing. Each round pushes correct distances at least one more edge along every shortest path.',
      ],
      lines: [3, 4, 5, 6],
      scene: scene({ dist: { S: 0, A: 1, B: 4, C: 4, D: 6 }, hot: ['AC', 'CD'], skip: ['SA', 'SB', 'BA', 'BC'], cur: ['C', 'D'] }),
      panel: [
        { label: 'round', sub: 'of 4', value: 2 },
        { label: 'dist[C]', sub: 'was 10', value: 4, hot: true },
        { label: 'dist[D]', sub: '4 + 2', value: 6 },
      ],
    },
    {
      title: 'Rounds 3 and 4: quiet',
      tag: 'Rounds',
      body: [
        'A shortest path visits each node at most once, so it has at most **V − 1** edges. After V − 1 rounds every such path has been fully pushed through.',
        'Here rounds 3 and 4 change nothing. A common shortcut: stop as soon as a whole round makes no change.',
      ],
      lines: [3, 4],
      scene: scene({ dist: FINAL, skip: ALL }),
      panel: [
        { label: 'round', sub: 'no change', value: '3–4' },
        { label: 'changes', sub: 'this round', value: 0, hot: true },
      ],
    },
    {
      title: 'Extra pass: all calm',
      tag: 'Check',
      body: [
        'One more scan of every edge acts as a test. If any distance could still drop, something is wrong. Here none can, so the answers are final.',
        'From S: A = 1 (S→B→A), B = 4, C = 4 (S→B→A→C), D = 6.',
      ],
      lines: [7, 8, 10],
      scene: scene({ dist: FINAL, done: true }),
      panel: [
        { label: 'A', sub: 'S→B→A', value: 1 },
        { label: 'B', sub: 'S→B', value: 4 },
        { label: 'C', sub: '…→A→C', value: 4 },
        { label: 'D', sub: '…→C→D', value: 6, hot: true },
      ],
    },
    {
      title: 'Catching a negative cycle',
      tag: 'Result',
      body: [
        'Add D→B with weight −5. Now the loop B→A→C→D→B sums to −3 + 3 + 2 − 5 = **−3**, so every lap makes the trip cheaper and no shortest path exists.',
        'After 4 rounds A = −2, yet the extra pass still finds B→A lowering it to −5, so we report a **negative cycle**. Bellman–Ford costs **O(V × E)** time and O(V) space.',
      ],
      lines: [7, 8, 9],
      scene: scene({ dist: { S: 0, A: -2, B: -2, C: 1, D: 3 }, cycle: true, cycleEdges: ['BA', 'AC', 'CD', 'DB'], cur: ['A'] }),
      panel: [
        { label: 'cycle', sub: 'B→A→C→D→B', value: '−3', hot: true },
        { label: 'B→A', sub: '−2 − 3', value: '−5' },
        { label: 'time', sub: 'V − 1 rounds × E', value: 'O(VE)' },
      ],
    },
  ],
}
