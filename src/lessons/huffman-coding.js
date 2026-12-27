// Huffman coding for the word "abracadabra": a×5, b×2, r×2, c×1, d×1.
// Drawn with a graph layer so every node keeps its id and glides as the trees merge.
const P = {
  c: [70, 270], d: [170, 270], b: [250, 270], r: [350, 270], a: [-80, 270],
  cd: [120, 180], br: [300, 180], n6: [210, 90], root: [70, 0],
}
const LABEL = { a: 'a·5', b: 'b·2', r: 'r·2', c: 'c·1', d: 'd·1', cd: '2', br: '4', n6: '6', root: '11' }
const MERGES = [
  ['cd', 'c', 'd'],
  ['br', 'b', 'r'],
  ['n6', 'cd', 'br'],
  ['root', 'a', 'n6'],
]

// k = merges done so far; tones = { id: tone }; hotEdges = set of 'from-to' to draw in accent
function forest(k, { tones = {}, hot = [], edgeTone = {}, aUp = false } = {}) {
  const ids = ['a', 'c', 'd', 'b', 'r', ...MERGES.slice(0, k).map((m) => m[0])]
  const nodes = ids.map((id) => {
    const [x, y] = id === 'a' && aUp ? [-80, 90] : P[id]
    return { id, x, y, label: LABEL[id], tone: tones[id] || (/^[a-z]$/.test(id) ? 'stone' : 'blush') }
  })
  const edges = []
  MERGES.slice(0, k).forEach(([p, l, r]) => {
    edges.push({ from: p, to: l, w: 0, tone: edgeTone[`${p}-${l}`] || (hot.includes(p) ? 'accent' : 'dark') })
    edges.push({ from: p, to: r, w: 1, tone: edgeTone[`${p}-${r}`] || (hot.includes(p) ? 'accent' : 'dark') })
  })
  return { type: 'graph', id: 'h', nodes, edges }
}
const queue = (items) => ({
  type: 'array', id: 'q', title: 'queue', at: [-300, -10],
  cells: items.map(([w]) => w), labels: items.map(([, n]) => n),
})

export default {
  panelTitle: 'Huffman',
  code: [
    'huffman(counts):',
    '    queue ← one leaf per symbol, by weight',
    '    while queue has more than one tree:',
    '        x ← popLightest(queue)',
    '        y ← popLightest(queue)',
    '        z ← node(weight = x.w + y.w)',
    '        z.left ← x, z.right ← y   // edges 0 and 1',
    '        push(queue, z)',
    '    return the last tree        // left = 0, right = 1',
  ],
  steps: [
    {
      title: 'Count the letters',
      tag: 'Concept',
      body: [
        '"abracadabra" has 11 letters: a ×5, b ×2, r ×2, c ×1, d ×1. A fixed code needs 3 bits per letter: **33 bits**.',
        'Huffman coding gives common letters short codes and rare letters long ones. Each letter starts as its own one-node tree.',
      ],
      picture: 'Morse code: the common letter E is a single dot.',
      lines: [1, 2],
      scene: [forest(0), queue([[1, 'c'], [1, 'd'], [2, 'b'], [2, 'r'], [5, 'a']])],
      panel: [
        { label: 'letters', sub: 'in the text', value: 11 },
        { label: 'fixed code', sub: '3 bits each', value: '33 bits' },
      ],
    },
    {
      title: 'Merge the two lightest',
      tag: 'Greedy step',
      body: [
        'The greedy rule: take the **two lightest** trees and join them under a new parent whose weight is their sum.',
        'c and d weigh 1 each, so they become a tree of weight **2**. The left edge means bit 0, the right edge bit 1.',
      ],
      lines: [4, 5, 6, 7, 8],
      scene: [forest(1, { hot: ['cd'], tones: { cd: 'accent' } }), queue([[2, 'cd'], [2, 'b'], [2, 'r'], [5, 'a']])],
      panel: [{ label: 'merged', sub: 'c·1 + d·1', value: 2, hot: true }, { label: 'trees left', sub: 'in queue', value: 4 }],
    },
    {
      title: 'A tie is fine',
      tag: 'Greedy step',
      body: [
        'Now three trees weigh 2: the new one, b and r. Any two of them work; picking b and r gives a tree of weight **4**.',
        'Ties can change which codes you get, but never the total length.',
      ],
      lines: [4, 5, 6, 7, 8],
      scene: [forest(2, { hot: ['br'], tones: { br: 'accent' } }), queue([[2, 'cd'], [4, 'br'], [5, 'a']])],
      panel: [{ label: 'merged', sub: 'b·2 + r·2', value: 4, hot: true }, { label: 'trees left', sub: 'in queue', value: 3 }],
    },
    {
      title: 'Merge 2 and 4',
      tag: 'Greedy step',
      body: ['The lightest two are now the trees of weight 2 and 4 (a still weighs 5). They join into a tree of weight **6**.'],
      lines: [4, 5, 6, 7, 8],
      scene: [forest(3, { hot: ['n6'], tones: { n6: 'accent' } }), queue([[5, 'a'], [6, '6']])],
      panel: [{ label: 'merged', sub: '2 + 4', value: 6, hot: true }, { label: 'trees left', sub: 'in queue', value: 2 }],
    },
    {
      title: 'One tree left',
      tag: 'Greedy step',
      body: [
        'Finally a·5 joins the 6-tree, making the root of weight **11**, the length of the whole text.',
        'Only one tree remains, so the loop stops.',
      ],
      lines: [3, 9],
      scene: [forest(4, { hot: ['root'], tones: { root: 'accent' }, aUp: true }), queue([[11, 'all']])],
      panel: [{ label: 'root', sub: 'total weight', value: 11, hot: true }, { label: 'trees left', sub: 'in queue', value: 1 }],
    },
    {
      title: 'Read the codes',
      tag: 'Codes',
      body: [
        'A letter’s code is the path from the root to its leaf: left adds 0, right adds 1.',
        'c is right, left, left: **100**. In the same way a = 0, d = 101, b = 110, r = 111.',
      ],
      lines: [9],
      scene: [
        forest(4, {
          aUp: true,
          tones: { root: 'accent', n6: 'accent', cd: 'accent', c: 'mint' },
          edgeTone: { 'root-n6': 'accent', 'n6-cd': 'accent', 'cd-c': 'accent' },
        }),
        queue([[11, 'all']]),
      ],
      panel: [
        { label: 'a', sub: '5 times', value: '0' },
        { label: 'c', sub: '1 time', value: '100', hot: true },
        { label: 'd', sub: '1 time', value: '101' },
        { label: 'b, r', sub: '2 times each', value: '110, 111' },
      ],
    },
    {
      title: 'Shorter, and still clear',
      tag: 'Result',
      body: [
        'Total: 5 × 1 bit for a, plus 6 letters × 3 bits = **23 bits** instead of 33.',
        'Letters sit only at leaves, so no code is the start of another and decoding is never ambiguous. With a heap as the queue, building the tree takes **O(n log n)** for n symbols.',
      ],
      lines: [9],
      scene: [forest(4, { aUp: true, tones: { a: 'mint', b: 'mint', r: 'mint', c: 'mint', d: 'mint' } }), queue([[11, 'all']])],
      panel: [
        { label: 'Huffman', sub: 'bits used', value: 23, hot: true },
        { label: 'fixed', sub: 'bits used', value: 33 },
        { label: 'time', sub: 'heap merges', value: 'n log n' },
      ],
    },
  ],
}
