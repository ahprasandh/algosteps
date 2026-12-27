// Dijkstra's algorithm on one small weighted, undirected graph.
const POS = { A: [0, 100], B: [160, 0], C: [160, 210], D: [330, 0], E: [330, 210] }
const EDGES = [['A', 'B', 4], ['A', 'C', 1], ['C', 'B', 2], ['B', 'D', 5], ['C', 'D', 8], ['C', 'E', 10], ['D', 'E', 2]]
const INF = '∞'
const key = (a, b) => [a, b].sort().join('')

// settled: done nodes, cur: node being popped, dist: label per node,
// tree: edges on the current best-path tree, hot: edges relaxed this step
function scene({ settled = [], cur = null, dist = {}, tree = [], hot = [], dim = [], pq = [], pqHot = [] }) {
  const tk = new Set(tree.map((e) => key(...e.split('')))), hk = new Set(hot.map((e) => key(...e.split(''))))
  const dk = new Set(dim.map((e) => key(...e.split(''))))
  const nodes = Object.entries(POS).map(([id, [x, y]]) => {
    const d = dist[id] ?? INF
    const tone = id === cur ? 'accent' : settled.includes(id) ? 'dark' : d !== INF ? 'blush' : 'stone'
    return { id, x, y, tone, tag: String(d), tagTone: id === cur ? 'accent' : d === INF ? 'quiet' : 'dark' }
  })
  const edges = EDGES.map(([a, b, w]) => {
    const k = key(a, b)
    return { from: a, to: b, w, tone: hk.has(k) ? 'accent' : tk.has(k) ? 'dark' : dk.has(k) ? 'dim' : undefined }
  })
  const queue = pq.length
    ? pq.map((v, i) => ({ v, tone: pqHot.includes(i) ? 'accent' : v.startsWith('~') ? 'dim' : 'stone' }))
    : [{ v: '', tone: 'ghost' }]
  return [
    { type: 'graph', id: 'g', nodes, edges },
    { type: 'array', id: 'pq', at: [60, 340], title: 'queue', cells: queue.map((c) => ({ ...c, v: c.v.replace('~', '') })), index: false },
  ]
}

export default {
  panelTitle: 'Dijkstra',
  code: [
    'dijkstra(G, s):',
    '    dist[v] ← ∞ for every v;  dist[s] ← 0',
    '    pq ← {(0, s)}',
    '    while pq not empty:',
    '        (d, u) ← pq.popMin()',
    '        if d > dist[u]: continue      // stale entry',
    '        for (v, w) in G[u]:',
    '            if d + w < dist[v]:',
    '                dist[v] ← d + w',
    '                pq.push((dist[v], v))',
    '    return dist',
  ],
  steps: [
    {
      title: 'Cheapest way from A',
      tag: 'Concept',
      body: [
        'Each road has a cost. We want the **shortest distance** from A to every other node, where a path costs the sum of its edge weights.',
        'Fewest hops is not the goal: A→B directly costs 4, but A→C→B costs only 1 + 2 = 3.',
      ],
      picture: 'Water poured at A spreads along pipes and reaches the nearest junctions first.',
      lines: [1],
      scene: scene({}),
      panel: [
        { label: 'nodes', sub: 'A to E', value: 5 },
        { label: 'edges', sub: 'all weights ≥ 0', value: 7 },
        { label: 'source', sub: 'start here', value: 'A', hot: true },
      ],
    },
    {
      title: 'Start: A is 0, rest unknown',
      tag: 'Setup',
      body: [
        'Every node gets a tentative distance. The source starts at **0** and everything else at ∞, meaning "no route found yet".',
        'A **priority queue** holds (distance, node) pairs and always hands back the smallest distance first.',
      ],
      lines: [2, 3],
      scene: scene({ dist: { A: 0 }, pq: ['A:0'] }),
      panel: [
        { label: 'dist[A]', sub: 'source', value: 0, hot: true },
        { label: 'others', sub: 'not reached', value: '∞' },
        { label: 'queue', sub: 'entries', value: 1 },
      ],
    },
    {
      title: 'Pop A, relax its edges',
      tag: 'Relax',
      body: [
        'Pop A (distance 0). Its distance is now final, so we **relax** each edge out of it: can going through A beat what a neighbour has?',
        'B: 0 + 4 = 4 beats ∞. C: 0 + 1 = 1 beats ∞. Both get pushed into the queue.',
      ],
      lines: [5, 7, 8, 9, 10],
      scene: scene({ cur: 'A', dist: { A: 0, B: 4, C: 1 }, tree: [], hot: ['AB', 'AC'], pq: ['C:1', 'B:4'], pqHot: [0, 1] }),
      panel: [
        { label: 'u', sub: 'popped', value: 'A', hot: true },
        { label: 'dist[B]', sub: '0 + 4', value: 4 },
        { label: 'dist[C]', sub: '0 + 1', value: 1 },
      ],
    },
    {
      title: 'Pop C, B gets cheaper',
      tag: 'Relax',
      body: [
        'C has the smallest entry (1), so it comes out next and is settled. Relaxing its edges: B via C is 1 + 2 = **3**, better than 4. D becomes 9 and E becomes 11.',
        'The old "B:4" entry stays in the queue. Removing it would be slow, so we leave it and ignore it later.',
      ],
      lines: [5, 7, 8, 9, 10],
      scene: scene({ settled: ['A'], cur: 'C', dist: { A: 0, B: 3, C: 1, D: 9, E: 11 }, tree: ['AC'], hot: ['CB', 'CD', 'CE'], dim: ['AB'], pq: ['B:3', '~B:4', 'D:9', 'E:11'], pqHot: [0, 2, 3] }),
      panel: [
        { label: 'u', sub: 'popped', value: 'C', hot: true },
        { label: 'dist[B]', sub: 'was 4', value: 3 },
        { label: 'dist[D]', sub: '1 + 8', value: 9 },
        { label: 'dist[E]', sub: '1 + 10', value: 11 },
      ],
    },
    {
      title: 'Pop B, D improves',
      tag: 'Relax',
      body: [
        'B comes out at 3 and is settled. Through B, D costs 3 + 5 = **8**, which beats 9, so D drops to 8.',
        'Each node is settled with its true distance because every edge is non-negative: nothing found later can be cheaper.',
      ],
      lines: [5, 7, 8, 9, 10],
      scene: scene({ settled: ['A', 'C'], cur: 'B', dist: { A: 0, B: 3, C: 1, D: 8, E: 11 }, tree: ['AC', 'CB', 'CE'], hot: ['BD'], dim: ['AB', 'CD'], pq: ['~B:4', 'D:8', '~D:9', 'E:11'], pqHot: [1] }),
      panel: [
        { label: 'u', sub: 'popped', value: 'B', hot: true },
        { label: 'dist[D]', sub: 'was 9', value: 8 },
      ],
    },
    {
      title: 'Skip stale, pop D',
      tag: 'Relax',
      body: [
        'The next entry is the old "B:4". Since 4 > dist[B] = 3 it is **stale**, so we throw it away.',
        'Then D comes out at 8. Through D, E costs 8 + 2 = 10, beating 11.',
      ],
      lines: [5, 6, 8, 9, 10],
      scene: scene({ settled: ['A', 'C', 'B'], cur: 'D', dist: { A: 0, B: 3, C: 1, D: 8, E: 10 }, tree: ['AC', 'CB', 'BD'], hot: ['DE'], dim: ['AB', 'CD', 'CE'], pq: ['E:10', '~D:9', '~E:11'], pqHot: [0] }),
      panel: [
        { label: 'skipped', sub: 'stale B:4', value: 'B:4' },
        { label: 'u', sub: 'popped', value: 'D', hot: true },
        { label: 'dist[E]', sub: 'was 11', value: 10 },
      ],
    },
    {
      title: 'Pop E, the queue drains',
      tag: 'Settle',
      body: [
        'E comes out at 10. Its only neighbours are already settled, so nothing changes. The last two entries are stale and get skipped.',
        'The dark edges form the **shortest-path tree**: follow them back from any node to reach A by its cheapest route.',
      ],
      lines: [4, 5, 6],
      scene: scene({ settled: ['A', 'C', 'B', 'D'], cur: 'E', dist: { A: 0, B: 3, C: 1, D: 8, E: 10 }, tree: ['AC', 'CB', 'BD', 'DE'], dim: ['AB', 'CD', 'CE'], pq: ['~D:9', '~E:11'] }),
      panel: [
        { label: 'u', sub: 'popped', value: 'E', hot: true },
        { label: 'queue', sub: 'only stale left', value: 2 },
      ],
    },
    {
      title: 'All distances final',
      tag: 'Result',
      body: [
        'From A: C = 1, B = 3, D = 8, E = 10. For example, E is reached by A→C→B→D→E, costing 1 + 2 + 5 + 2.',
        'With a binary heap Dijkstra runs in **O((V + E) log V)** time and O(V + E) space. It needs non-negative weights; for negative edges use Bellman–Ford.',
      ],
      lines: [11],
      scene: scene({ settled: ['A', 'B', 'C', 'D', 'E'], dist: { A: 0, B: 3, C: 1, D: 8, E: 10 }, tree: ['AC', 'CB', 'BD', 'DE'], dim: ['AB', 'CD', 'CE'] }),
      panel: [
        { label: 'B', sub: 'A→C→B', value: 3 },
        { label: 'D', sub: '…→B→D', value: 8 },
        { label: 'E', sub: '…→D→E', value: 10, hot: true },
        { label: 'time', sub: 'binary heap', value: 'O(E log V)' },
      ],
    },
  ],
}
