// Cycle detection in a directed graph with white / grey / black DFS colouring.
const POS = { A: [0, 0], B: [130, -70], C: [130, 80], D: [280, -60], E: [260, 160], F: [360, 60] }
const EDGES = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['E', 'F'], ['F', 'C']]
const IDS = Object.keys(POS)

// grey: current DFS path (bottom → top), black: finished, hot: edges to highlight, dim: edges checked and dismissed
const frame = ({ grey = [], black = [], tree = [], hot = [], dim = [], tags = {}, tagTone = {}, cycle = false, final = false }) => {
  const top = grey[grey.length - 1]
  const nodes = IDS.map((id) => {
    const [x, y] = POS[id]
    let tone
    if (final) tone = ['C', 'E', 'F'].includes(id) ? 'mint' : 'dim'
    else if (cycle && ['C', 'E', 'F'].includes(id)) tone = 'accent'
    else if (id === top) tone = 'accent'
    else if (grey.includes(id)) tone = 'blush'
    else if (black.includes(id)) tone = 'dark'
    return { id, x, y, tone, tag: tags[id], tagTone: tagTone[id] }
  })
  const edges = EDGES.map(([a, b]) => {
    const k = a + b
    let tone
    if (hot.includes(k)) tone = 'accent'
    else if (dim.includes(k) || final) tone = 'dim'
    else if (tree.includes(k)) tone = 'dark'
    return { from: a, to: b, tone }
  })
  const cells = Array.from({ length: 4 }, (_, i) => {
    const v = grey[i]
    if (v === undefined) return { v: '', tone: 'ghost' }
    if (final) return { v, tone: i > 0 ? 'mint' : 'dim' }
    return { v, tone: cycle && i > 0 ? 'accent' : v === top ? 'accent' : 'blush' }
  })
  return [
    { type: 'graph', id: 'g', directed: true, nodes, edges },
    { type: 'array', id: 'p', at: [-60, 230], title: 'path', cells, index: false },
  ]
}

export default {
  panelTitle: 'Colours',
  code: [
    'colour[v] ← white for every v',
    'visit(u):',
    '    colour[u] ← grey          // on the current path',
    '    for w in out[u]:',
    '        if colour[w] = grey: return CYCLE',
    '        if colour[w] = white: visit(w)',
    '    colour[u] ← black         // finished for good',
    'for v in V: if colour[v] = white: visit(v)',
  ],
  steps: [
    {
      title: 'Can you go round in a loop?',
      tag: 'Concept',
      body: [
        'In a directed graph, a **cycle** is a path that follows the arrows and comes back to where it started. Here C → E → F → C is one, but it is easy to miss.',
        'Cycles matter whenever edges mean "depends on": a loop of dependencies can never be finished.',
      ],
      picture: 'Three friends who each refuse to leave until another one has left first.',
      lines: [1],
      scene: frame({}),
      panel: [
        { label: 'V, E', sub: 'graph size', value: '6, 7' },
        { label: 'white', sub: 'not visited yet', value: 6 },
      ],
    },
    {
      title: 'Three colours',
      tag: 'Idea',
      body: [
        'Run DFS and paint each vertex. **White**: not visited. **Grey**: on the path we are walking right now. **Black**: fully explored.',
        'We start at A and paint it grey. The grey vertices always form the current path from the start.',
      ],
      lines: [2, 3, 8],
      scene: frame({ grey: ['A'] }),
      panel: [
        { label: 'grey', sub: 'current path', value: 'A', hot: true },
        { label: 'black', sub: 'finished', value: '–' },
      ],
    },
    {
      title: 'Walk A → B → D',
      tag: 'Step',
      body: [
        'A\'s first arrow leads to white B, so visit it. B\'s arrow leads to white D, so visit that too. The grey path is now **A, B, D**.',
      ],
      lines: [4, 6],
      scene: frame({ grey: ['A', 'B', 'D'], hot: ['AB', 'BD'] }),
      panel: [
        { label: 'grey', sub: 'current path', value: 'A B D', hot: true },
        { label: 'black', sub: 'finished', value: '–' },
      ],
    },
    {
      title: 'D and B turn black',
      tag: 'Finish',
      body: [
        'D has no outgoing arrows, so it is done: paint it **black**. Back in B there are no arrows left either, so B turns black as well.',
        'Black means "everything reachable from here has been checked, and no loop was found".',
      ],
      lines: [7],
      scene: frame({ grey: ['A'], black: ['B', 'D'], tree: ['AB', 'BD'] }),
      panel: [
        { label: 'grey', sub: 'current path', value: 'A', hot: true },
        { label: 'black', sub: 'finished', value: 'D B' },
      ],
    },
    {
      title: 'C → D is not a loop',
      tag: 'Check',
      body: [
        'A\'s next arrow goes to C, which turns grey. C points at D, which we have **already seen**, but D is black, not grey.',
        'A black target just means two routes lead to the same place. It is not on our current path, so there is no cycle here.',
      ],
      lines: [4, 5, 6],
      scene: frame({ grey: ['A', 'C'], black: ['B', 'D'], tree: ['AB', 'BD'], hot: ['AC'], dim: ['CD'], tags: { D: 'black: ok' } }),
      panel: [
        { label: 'colour[D]', sub: 'target of C → D', value: 'black', hot: true },
        { label: 'grey', sub: 'current path', value: 'A C' },
      ],
    },
    {
      title: 'Walk C → E → F',
      tag: 'Step',
      body: [
        'C\'s next arrow leads to white E, and E leads to white F. Both turn grey, so the current path is **A, C, E, F**.',
      ],
      lines: [4, 6],
      scene: frame({ grey: ['A', 'C', 'E', 'F'], black: ['B', 'D'], tree: ['AB', 'BD', 'AC'], dim: ['CD'], hot: ['CE', 'EF'] }),
      panel: [
        { label: 'grey', sub: 'current path', value: 'A C E F', hot: true },
        { label: 'black', sub: 'finished', value: 'D B' },
      ],
    },
    {
      title: 'F → C hits grey',
      tag: 'Found',
      body: [
        'F points back to C, and C is **grey**: it is still on the path we are walking. Following the arrows from C we reached F, and F leads back to C.',
        'That arrow is a **back edge**, and it closes the cycle C → E → F → C. We can stop and report it.',
      ],
      lines: [5],
      scene: frame({ grey: ['A', 'C', 'E', 'F'], black: ['B', 'D'], tree: ['AB', 'BD', 'AC'], dim: ['CD'], hot: ['CE', 'EF', 'FC'], cycle: true, tags: { C: 'grey!' }, tagTone: { C: 'accent' } }),
      panel: [
        { label: 'colour[C]', sub: 'target of F → C', value: 'grey', hot: true },
        { label: 'cycle', sub: 'found', value: 'C E F' },
      ],
    },
    {
      title: 'Cost and the undirected case',
      tag: 'Result',
      body: [
        'One DFS over the graph finds a cycle if one exists, in **O(V + E)** time with O(V) for the colours.',
        'For an undirected graph, two colours are enough: a cycle exists if DFS meets an already-seen neighbour that is **not the parent** it just came from.',
      ],
      lines: [5, 8],
      scene: frame({ grey: ['A', 'C', 'E', 'F'], black: ['B', 'D'], tree: ['AB', 'BD', 'AC'], hot: ['CE', 'EF', 'FC'], final: true, tags: { C: 'cycle' } }),
      panel: [
        { label: 'answer', sub: 'has a cycle?', value: 'yes', hot: true },
        { label: 'time', sub: 'one DFS', value: 'O(V+E)' },
      ],
    },
  ],
}
