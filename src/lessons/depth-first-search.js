// Depth-first search (recursive) on a 6-vertex undirected graph, starting at A.
const POS = { A: [0, 20], B: [130, -50], C: [130, 110], D: [270, -100], E: [270, 20], F: [280, 140] }
const EDGES = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['B', 'E'], ['C', 'F'], ['E', 'F']]
const IDS = Object.keys(POS)
const ek = (a, b) => [a, b].sort().join('')

// One frame of the search.
// stack: call stack bottom→top, done: finished vertices, order: visit order so far,
// tree: discovery edges, hot: edge just followed, dim: edges that hit an already-seen vertex
const frame = ({ stack = [], done = [], order = [], tree = [], hot = null, dim = [], final = false }) => {
  const top = stack[stack.length - 1]
  const nodes = IDS.map((id) => {
    const [x, y] = POS[id]
    let tone
    if (final) tone = 'dark'
    else if (id === top) tone = 'accent'
    else if (done.includes(id)) tone = 'dark'
    else if (stack.includes(id)) tone = 'blush'
    const k = order.indexOf(id)
    return { id, x, y, tone, tag: k < 0 ? undefined : `#${k + 1}`, tagTone: id === top && !final ? 'accent' : 'dark' }
  })
  const edges = EDGES.map(([a, b]) => {
    const k = ek(a, b)
    let tone
    if (hot === k) tone = 'accent'
    else if (tree.includes(k)) tone = 'dark'
    else if (dim.includes(k)) tone = 'dim'
    else if (final) tone = 'ghost'
    return { from: a, to: b, tone }
  })
  return [
    { type: 'graph', id: 'g', nodes, edges },
    { type: 'stack', id: 's', at: [430, -20], title: 'call stack', w: 90, d: 60, items: stack.map((v) => ({ label: `dfs(${v})` })) },
  ]
}

export default {
  panelTitle: 'DFS state',
  code: [
    'dfs(u):',
    '    mark u seen, record visit',
    '    for w in adj[u]:',
    '        if w not seen:',
    '            dfs(w)            // go deeper first',
    '    // all neighbours done: return (backtrack)',
  ],
  steps: [
    {
      title: 'Go deep, then back up',
      tag: 'Concept',
      body: [
        '**Depth-first search** (DFS) follows one path as far as it can go. Only when it hits a dead end does it back up to the last fork and try another branch.',
        'Recursion gives us the backing-up for free: the **call stack** remembers the path we came along.',
      ],
      picture: 'Exploring a maze with one hand always on the wall, retracing your steps at dead ends.',
      lines: [1],
      scene: frame({}),
      panel: [
        { label: 'start', sub: 'source vertex', value: 'A' },
        { label: 'order', sub: 'neighbours tried', value: 'A→Z' },
      ],
    },
    {
      title: 'Visit A',
      tag: 'Step',
      body: [
        'Call `dfs(A)`. Mark A as seen and give it visit number **#1**. Its neighbours are B and C; we try B first.',
      ],
      lines: [1, 2],
      scene: frame({ stack: ['A'], order: ['A'] }),
      panel: [
        { label: 'stack', sub: 'bottom → top', value: 'A', hot: true },
        { label: 'visited', sub: 'so far', value: 'A' },
      ],
    },
    {
      title: 'Dive into B',
      tag: 'Step',
      body: [
        'B is unseen, so call `dfs(B)` straight away, before even looking at C. B becomes #2 and sits on top of the stack.',
      ],
      lines: [3, 4, 5],
      scene: frame({ stack: ['A', 'B'], order: ['A', 'B'], hot: 'AB' }),
      panel: [
        { label: 'stack', sub: 'bottom → top', value: 'A B', hot: true },
        { label: 'visited', sub: 'so far', value: 'A B' },
      ],
    },
    {
      title: 'Dead end at D',
      tag: 'Step',
      body: [
        'From B, the first unseen neighbour is D, so we dive again: D is #3.',
        'D\'s only neighbour is B, which is already seen. There is nowhere new to go, so D is **finished**.',
      ],
      lines: [3, 4, 5, 6],
      scene: frame({ stack: ['A', 'B', 'D'], order: ['A', 'B', 'D'], tree: ['AB'], hot: 'BD' }),
      panel: [
        { label: 'stack', sub: 'bottom → top', value: 'A B D', hot: true },
        { label: 'visited', sub: 'so far', value: 'A B D' },
      ],
    },
    {
      title: 'Back up, try E',
      tag: 'Backtrack',
      body: [
        '`dfs(D)` returns and is popped off the stack, so we are **back at B**. B\'s next neighbour E is unseen: E becomes #4.',
      ],
      lines: [5, 6],
      scene: frame({ stack: ['A', 'B', 'E'], order: ['A', 'B', 'D', 'E'], done: ['D'], tree: ['AB', 'BD'], hot: 'BE' }),
      panel: [
        { label: 'stack', sub: 'bottom → top', value: 'A B E', hot: true },
        { label: 'finished', sub: 'popped', value: 'D' },
      ],
    },
    {
      title: 'On to F',
      tag: 'Step',
      body: [
        'E\'s neighbours are B (seen) and F (new). Dive into F, which becomes #5. The path A → B → E → F is now four calls deep.',
      ],
      lines: [3, 4, 5],
      scene: frame({ stack: ['A', 'B', 'E', 'F'], order: ['A', 'B', 'D', 'E', 'F'], done: ['D'], tree: ['AB', 'BD', 'BE'], hot: 'EF' }),
      panel: [
        { label: 'stack', sub: 'bottom → top', value: 'A B E F', hot: true },
        { label: 'depth', sub: 'calls open', value: 4 },
      ],
    },
    {
      title: 'C is reached through F',
      tag: 'Step',
      body: [
        'F\'s unseen neighbour is C, so C becomes #6, five calls deep. Notice we reached C the **long way round**, not directly from A.',
        'C\'s neighbours A and F are both seen, so C is a dead end.',
      ],
      lines: [3, 4, 5],
      scene: frame({ stack: ['A', 'B', 'E', 'F', 'C'], order: ['A', 'B', 'D', 'E', 'F', 'C'], done: ['D'], tree: ['AB', 'BD', 'BE', 'EF'], hot: 'CF', dim: ['AC'] }),
      panel: [
        { label: 'stack', sub: 'bottom → top', value: 'A B E F C', hot: true },
        { label: 'depth', sub: 'calls open', value: 5 },
      ],
    },
    {
      title: 'Unwind back to A',
      tag: 'Backtrack',
      body: [
        'Now the calls return one by one: C, F, E and B each find no unseen neighbours left and pop off the stack.',
        'We are **back in dfs(A)**. Its last neighbour C was already visited, so the edge A–C is skipped. When `dfs(A)` returns, the stack is empty.',
      ],
      lines: [3, 4, 6],
      scene: frame({ stack: ['A'], order: ['A', 'B', 'D', 'E', 'F', 'C'], done: ['B', 'C', 'D', 'E', 'F'], tree: ['AB', 'BD', 'BE', 'EF', 'CF'], dim: ['AC'] }),
      panel: [
        { label: 'stack', sub: 'bottom → top', value: 'A', hot: true },
        { label: 'finished', sub: 'popped', value: 5 },
      ],
    },
    {
      title: 'Visit order and cost',
      tag: 'Result',
      body: [
        'Visit order: **A, B, D, E, F, C**. The dark edges form a DFS tree; the dashed edge A–C was never needed.',
        'Each vertex is entered once and each edge looked at from both ends, so DFS is **O(V + E)** time, plus O(V) stack depth in the worst case.',
      ],
      lines: [1, 5],
      scene: frame({ stack: [], order: ['A', 'B', 'D', 'E', 'F', 'C'], tree: ['AB', 'BD', 'BE', 'EF', 'CF'], final: true }),
      panel: [
        { label: 'order', sub: 'visit sequence', value: 'ABDEFC', hot: true },
        { label: 'time', sub: 'each vertex + edge', value: 'O(V+E)' },
      ],
    },
  ],
}
