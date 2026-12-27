// Binary heaps: one min-heap drawn as a tree and as the array that actually stores it.
// Nodes are keyed by value so a swap makes the two blocks trade places.

// Heap tree on fixed slots: index i sits at depth ⌊log2(i+1)⌋, spread evenly across its level.
const heapTree = (id, a, { at = [0, 0], tones = {}, tags = {}, edges = {}, title, S = 90, dy = 80 } = {}) => {
  const nodes = a.map((v, i) => {
    const d = Math.floor(Math.log2(i + 1)), p = i - (2 ** d - 1), span = 4 * S / 2 ** d
    return { id: 'v' + v, label: v, x: -2 * S + (p + 0.5) * span, y: d * dy, tone: tones[i], tag: tags[i] }
  })
  const es = a.slice(1).map((v, k) => {
    const i = k + 1, par = (i - 1) >> 1
    return { from: 'v' + a[par], to: 'v' + v, tone: edges[i] }
  })
  return { type: 'graph', id, at, nodes, edges: es, title, titleAt: [-2 * S + 20, 10] }
}
const tree = (a, o = {}) => heapTree('t', a, { title: 'tree', ...o })
const arr = (a, o = {}) => ({ type: 'array', id: 'a', at: [-150, 230], title: 'array', cells: a, ...o })

const H0 = [2, 4, 3, 8, 7, 6]
const H1 = [2, 4, 3, 8, 7, 6, 1]
const H2 = [2, 4, 1, 8, 7, 6, 3]
const H3 = [1, 4, 2, 8, 7, 6, 3]

export default {
  panelTitle: 'Heap',
  code: [
    'parent(i) = ⌊(i − 1) / 2⌋',
    'left(i)   = 2i + 1',
    'right(i)  = 2i + 2',
    'insert(h, x):',
    '    h.append(x)                // next free slot',
    '    i ← h.length − 1',
    '    while i > 0 and h[i] < h[parent(i)]:',
    '        swap h[i], h[parent(i)]',
    '        i ← parent(i)          // climb one level',
  ],
  steps: [
    {
      title: 'Smallest value on top',
      tag: 'Concept',
      body: [
        'A **min-heap** is a binary tree with one rule: every parent is less than or equal to its children.',
        'Nothing is said about left versus right, so it is only loosely sorted. But the rule forces the smallest value, 2, to the root.',
      ],
      picture: 'A company org chart where every boss is shorter than everyone reporting to them.',
      lines: [],
      scene: [tree(H0, { tones: { 0: 'accent' }, tags: { 0: 'min' } }), arr(H0, { tones: { 0: 'accent' } })],
      panel: [
        { label: 'size', sub: 'values stored', value: 6 },
        { label: 'min', sub: 'always the root', value: 2, hot: true },
      ],
    },
    {
      title: 'The tree is really an array',
      tag: 'Layout',
      body: [
        'A heap is always a **complete** tree: every level is full except the last, which fills from the left.',
        'That means we can store it with no pointers at all. Read the tree level by level, left to right, and write the values into an array: 2 | 4 3 | 8 7 6.',
      ],
      lines: [],
      scene: [
        tree(H0, { tones: { 0: 'dark', 1: 'blush', 2: 'blush' } }),
        arr(H0, { tones: { 0: 'dark', 1: 'blush', 2: 'blush' }, range: { from: 3, to: 5, label: 'level 2' } }),
      ],
      panel: [
        { label: 'level 0', sub: 'index 0', value: '2' },
        { label: 'level 1', sub: 'index 1–2', value: '4 3' },
        { label: 'level 2', sub: 'index 3–5', value: '8 7 6', hot: true },
      ],
    },
    {
      title: 'Index math replaces pointers',
      tag: 'Concept',
      body: [
        'The children of index i live at **2i + 1** and **2i + 2**. Going up, the parent of i is ⌊(i − 1) / 2⌋.',
        'Take i = 1 (value 4): its children are at 3 and 4, holding 8 and 7. Back up from 4: ⌊3 / 2⌋ = 1.',
      ],
      lines: [1, 2, 3],
      scene: [
        tree(H0, { tones: { 1: 'accent', 3: 'blush', 4: 'blush' }, tags: { 1: 'i = 1' }, edges: { 3: 'accent', 4: 'accent' } }),
        arr(H0, { hot: [1], tones: { 3: 'blush', 4: 'blush' }, pointers: [{ i: 1, label: 'i', tone: 'accent' }, { i: 3, label: '2i+1' }, { i: 4, label: '2i+2' }] }),
      ],
      panel: [
        { label: 'i', sub: 'value 4', value: 1, hot: true },
        { label: 'left', sub: '2·1 + 1', value: 3 },
        { label: 'right', sub: '2·1 + 2', value: 4 },
      ],
    },
    {
      title: 'Insert 1 at the end',
      tag: 'Insert',
      body: [
        'To insert 1, put it in the next free slot: index 6. In the tree, that is the right child of 3.',
        'The shape stays complete, but the rule is broken: 1 is smaller than its parent 3.',
      ],
      lines: [4, 5, 6],
      scene: [
        tree(H1, { tones: { 6: 'accent', 2: 'blush' }, tags: { 6: 'new' }, edges: { 6: 'accent' } }),
        arr(H1, { hot: [6], tones: { 2: 'blush' }, pointers: [{ i: 6, label: 'i', tone: 'accent' }, { i: 2, label: 'parent' }] }),
      ],
      panel: [
        { label: 'i', sub: 'new slot', value: 6, hot: true },
        { label: 'parent', sub: '⌊5 / 2⌋', value: 2 },
        { label: 'h[i] < h[p]', sub: '1 < 3', value: 'yes' },
      ],
    },
    {
      title: 'Sift up: swap with 3',
      tag: 'Swap',
      body: [
        '**Sift-up** repairs the rule by swapping the new value with its parent while it is smaller.',
        '1 and 3 trade places. Now 1 sits at index 2, and its new parent is index 0, holding 2.',
      ],
      lines: [7, 8, 9],
      scene: [
        tree(H2, { tones: { 2: 'accent', 0: 'blush' }, edges: { 2: 'accent' } }),
        arr(H2, { hot: [2], tones: { 0: 'blush' }, pointers: [{ i: 2, label: 'i', tone: 'accent' }, { i: 0, label: 'parent' }] }),
      ],
      panel: [
        { label: 'i', sub: 'after one swap', value: 2, hot: true },
        { label: 'parent', sub: '⌊1 / 2⌋', value: 0 },
        { label: 'h[i] < h[p]', sub: '1 < 2', value: 'yes' },
      ],
    },
    {
      title: 'Swap with 2, reach the root',
      tag: 'Swap',
      body: [
        '1 is still smaller than its parent 2, so they swap too. Now 1 is at index 0, the root.',
        'The loop stops because there is no parent left. It would also stop early the moment a parent was smaller.',
      ],
      lines: [7, 8, 9],
      scene: [
        tree(H3, { tones: { 0: 'accent' }, tags: { 0: 'min' }, edges: { 2: 'accent' } }),
        arr(H3, { hot: [0], pointers: [{ i: 0, label: 'i', tone: 'accent' }] }),
      ],
      panel: [
        { label: 'i', sub: 'at the root', value: 0, hot: true },
        { label: 'swaps', sub: 'levels climbed', value: 2 },
      ],
    },
    {
      title: 'Heap restored',
      tag: 'Result',
      body: [
        'Every parent is again ≤ its children, and the array reads 1 4 2 8 7 6 3. Only the values on the path from the new slot to the root moved (shaded).',
        'Sift-up climbs at most one level per swap, and a complete tree of n values is about log₂ n levels tall. So insert is **O(log n)**, and reading the minimum is O(1).',
      ],
      lines: [4],
      scene: [
        tree(H3, { tones: { 0: 'mint', 2: 'dark', 6: 'dark' }, tags: { 0: 'min' } }),
        arr(H3, { tones: { 0: 'mint', 2: 'dark', 6: 'dark' } }),
      ],
      panel: [
        { label: 'size', sub: 'values stored', value: 7 },
        { label: 'height', sub: 'levels below root', value: 2 },
        { label: 'insert', sub: 'worst case', value: 'O(log n)', hot: true },
      ],
    },
  ],
}
