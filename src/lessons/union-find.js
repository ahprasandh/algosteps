// Union-Find (disjoint sets) on six elements 0..5, union by size + path compression.
// Each step gives the parent array, a layout for the forest, and highlights.
const IDS = [0, 1, 2, 3, 4, 5]

function scene({ parent, pos, size = {}, hotNodes = [], hotEdges = [], cells = [], root = [] }) {
  const nodes = IDS.map((i) => {
    const isRoot = parent[i] === i
    return {
      id: String(i), x: pos[i][0], y: pos[i][1],
      tone: hotNodes.includes(i) ? 'accent' : root.includes(i) ? 'mint' : isRoot ? 'dark' : 'stone',
      tag: isRoot && size[i] > 1 ? `size ${size[i]}` : undefined,
      tagTone: hotNodes.includes(i) ? 'accent' : 'dark',
    }
  })
  const edges = IDS.filter((i) => parent[i] !== i).map((i) => ({
    from: String(i), to: String(parent[i]), tone: hotEdges.includes(i) ? 'accent' : undefined,
  }))
  return [
    { type: 'graph', id: 'f', directed: true, nodes, edges },
    { type: 'array', id: 'p', at: [-10, 330], title: 'parent', cells: parent, hot: cells },
  ]
}

const P1 = { 0: [0, 0], 1: [90, 0], 2: [180, 0], 3: [270, 0], 4: [360, 0], 5: [450, 0] }
const P2 = { 0: [0, 0], 1: [0, 120], 2: [150, 0], 3: [270, 0], 4: [360, 0], 5: [450, 0] }
const P3 = { 0: [0, 0], 1: [0, 120], 2: [170, 0], 3: [170, 120], 4: [340, 0], 5: [340, 120] }
const P4 = { 0: [60, 0], 1: [0, 120], 2: [130, 120], 3: [130, 240], 4: [340, 0], 5: [340, 120] }
const P6 = { 0: [90, 0], 1: [-10, 120], 2: [90, 120], 3: [190, 120], 4: [340, 0], 5: [340, 120] }
const P7 = { 0: [150, 0], 1: [-10, 120], 2: [90, 120], 3: [190, 120], 4: [300, 120], 5: [300, 240] }
const P8 = { 0: [150, 0], 1: [-30, 120], 2: [60, 120], 3: [150, 120], 4: [240, 120], 5: [330, 120] }

export default {
  panelTitle: 'Disjoint sets',
  code: [
    'make(x):  parent[x] ← x,  size[x] ← 1',
    'find(x):',
    '    if parent[x] ≠ x:',
    '        parent[x] ← find(parent[x])   // path compression',
    '    return parent[x]',
    'union(a, b):',
    '    ra ← find(a),  rb ← find(b)',
    '    if ra = rb: return false          // already together',
    '    if size[ra] < size[rb]: swap ra, rb',
    '    parent[rb] ← ra                   // small under big',
    '    size[ra] ← size[ra] + size[rb]',
  ],
  steps: [
    {
      title: 'Six loners',
      tag: 'Concept',
      body: [
        '**Union-Find** tracks which items belong to the same group. It answers two questions fast: "are x and y together?" and "merge their groups".',
        'Each group is a tree, and the tree\'s root names the group. At the start every item is its own root: `parent[i] = i`.',
      ],
      picture: 'Clubs where every member knows who to ask, and the chain of asking ends at the club president.',
      lines: [1],
      scene: scene({ parent: [0, 1, 2, 3, 4, 5], pos: P1 }),
      panel: [
        { label: 'items', sub: '0 to 5', value: 6 },
        { label: 'groups', sub: 'all separate', value: 6, hot: true },
      ],
    },
    {
      title: 'union(0, 1)',
      tag: 'Union',
      body: [
        'To merge, find both roots (0 and 1) and point one at the other. Here `parent[1]` becomes 0.',
        'Arrows point from child to **parent**. The parent array below is the whole data structure; the trees are just a picture of it.',
      ],
      lines: [6, 7, 10, 11],
      scene: scene({ parent: [0, 0, 2, 3, 4, 5], pos: P2, size: { 0: 2 }, hotNodes: [1], hotEdges: [1], cells: [1] }),
      panel: [
        { label: 'parent[1]', sub: 'was 1', value: 0, hot: true },
        { label: 'size[0]', sub: 'members', value: 2 },
        { label: 'groups', sub: 'left', value: 5 },
      ],
    },
    {
      title: 'union(2, 3), union(4, 5)',
      tag: 'Union',
      body: [
        'Two more merges the same way: 3 hangs under 2, and 5 hangs under 4.',
        'Now there are three groups of two: {0, 1}, {2, 3} and {4, 5}. Each root carries its group **size**.',
      ],
      lines: [6, 7, 10, 11],
      scene: scene({ parent: [0, 0, 2, 2, 4, 4], pos: P3, size: { 0: 2, 2: 2, 4: 2 }, hotNodes: [3, 5], hotEdges: [3, 5], cells: [3, 5] }),
      panel: [
        { label: 'parent[3]', sub: 'now', value: 2 },
        { label: 'parent[5]', sub: 'now', value: 4 },
        { label: 'groups', sub: 'left', value: 3, hot: true },
      ],
    },
    {
      title: 'union(1, 3): roots merge',
      tag: 'Union',
      body: [
        'We never link the items themselves, only their roots. find(1) = 0 and find(3) = 2, so root 2 goes under root 0.',
        'With **union by size** the smaller tree always goes under the bigger one, which keeps trees shallow. Here sizes tie (2 and 2), so either way works; we keep 0 on top.',
      ],
      lines: [7, 9, 10, 11],
      scene: scene({ parent: [0, 0, 0, 2, 4, 4], pos: P4, size: { 0: 4, 4: 2 }, hotNodes: [2], hotEdges: [2], cells: [2] }),
      panel: [
        { label: 'find(1)', sub: 'root', value: 0 },
        { label: 'find(3)', sub: 'root', value: 2 },
        { label: 'parent[2]', sub: 'was 2', value: 0, hot: true },
        { label: 'size[0]', sub: '2 + 2', value: 4 },
      ],
    },
    {
      title: 'find(3) walks up',
      tag: 'Find',
      body: [
        'Which group is 3 in? Follow parent pointers until an item is its own parent: 3 → 2 → 0. The root is **0**.',
        'That took two hops. In a badly shaped tree such walks could get long.',
      ],
      lines: [2, 3, 5],
      scene: scene({ parent: [0, 0, 0, 2, 4, 4], pos: P4, size: { 0: 4, 4: 2 }, hotNodes: [3, 2], hotEdges: [3, 2], root: [0] }),
      panel: [
        { label: 'path', sub: 'followed', value: '3→2→0', hot: true },
        { label: 'hops', sub: 'to the root', value: 2 },
      ],
    },
    {
      title: 'Path compression',
      tag: 'Find',
      body: [
        'On the way back, find points every item it passed **straight at the root**. So `parent[3]` becomes 0.',
        'The answer is unchanged, but the next find(3) takes one hop instead of two.',
      ],
      lines: [3, 4, 5],
      scene: scene({ parent: [0, 0, 0, 0, 4, 4], pos: P6, size: { 0: 4, 4: 2 }, hotNodes: [3], hotEdges: [3], cells: [3], root: [0] }),
      panel: [
        { label: 'parent[3]', sub: 'was 2', value: 0, hot: true },
        { label: 'hops', sub: 'next time', value: 1 },
      ],
    },
    {
      title: 'union(5, 3): small under big',
      tag: 'Union',
      body: [
        'find(5) = 4 and find(3) = 0. Group 4 has size 2, group 0 has size 4, so the **smaller** root 4 goes under 0.',
        'Doing it the other way would put four items one level deeper instead of two.',
      ],
      lines: [7, 9, 10, 11],
      scene: scene({ parent: [0, 0, 0, 0, 0, 4], pos: P7, size: { 0: 6 }, hotNodes: [4], hotEdges: [4], cells: [4] }),
      panel: [
        { label: 'size[4]', sub: 'smaller', value: 2 },
        { label: 'size[0]', sub: 'bigger', value: 4 },
        { label: 'parent[4]', sub: 'was 4', value: 0, hot: true },
        { label: 'groups', sub: 'left', value: 1 },
      ],
    },
    {
      title: 'One flat group',
      tag: 'Result',
      body: [
        'A later find(5) walks 5 → 4 → 0 and compresses `parent[5]` to 0. Now every item points right at the root, so any find is one hop.',
        'With both tricks, each operation costs **O(α(n))** amortised, where α grows so slowly it is below 5 for any real input. Space is O(n).',
      ],
      lines: [2, 3, 4, 5],
      scene: scene({ parent: [0, 0, 0, 0, 0, 0], pos: P8, size: { 0: 6 }, hotNodes: [5], hotEdges: [5], cells: [5], root: [0] }),
      panel: [
        { label: 'parent[5]', sub: 'was 4', value: 0, hot: true },
        { label: 'groups', sub: 'left', value: 1 },
        { label: 'per op', sub: 'amortised', value: 'O(α(n))' },
      ],
    },
  ],
}
