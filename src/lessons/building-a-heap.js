// Building a heap: bottom-up heapify of one unordered array, shown as a tree and as the array.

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

const A0 = [9, 5, 7, 2, 4, 1, 3]
const A1 = [9, 5, 1, 2, 4, 7, 3]
const A2 = [9, 2, 1, 5, 4, 7, 3]
const A3 = [1, 2, 9, 5, 4, 7, 3]
const A4 = [1, 2, 3, 5, 4, 7, 9]
const leaves = { 3: 'dim', 4: 'dim', 5: 'dim', 6: 'dim' }

export default {
  panelTitle: 'Heapify',
  code: [
    'buildHeap(h):',
    '    for i from ⌊n / 2⌋ − 1 down to 0:',
    '        siftDown(h, i)',
    'siftDown(h, i):',
    '    loop:',
    '        s ← smallest of i, 2i + 1, 2i + 2',
    '        if s = i: return           // rule holds',
    '        swap h[i], h[s]',
    '        i ← s                      // keep sinking',
  ],
  steps: [
    {
      title: 'An array in no order',
      tag: 'Concept',
      body: [
        'We are handed 9 5 7 2 4 1 3 and want a min-heap. Inserting one value at a time works, but costs O(n log n).',
        'There is a faster way: fix the array **in place**, working from the bottom of the tree up.',
      ],
      picture: 'Tidying a pyramid of boxes by starting with the small piles near the floor.',
      lines: [1],
      scene: [tree(A0), arr(A0)],
      panel: [
        { label: 'n', sub: 'values', value: 7 },
        { label: 'heap?', sub: '9 is on top', value: 'no', hot: true },
      ],
    },
    {
      title: 'Leaves are already heaps',
      tag: 'Concept',
      body: [
        'A single node with no children trivially obeys the heap rule. Indices 3 to 6 are leaves, so they need no work at all.',
        'The last node that has a child is at ⌊n / 2⌋ − 1 = **2**. That is where we start, then walk back to index 0.',
      ],
      lines: [2],
      scene: [
        tree(A0, { tones: { ...leaves, 2: 'accent' }, tags: { 2: 'start' } }),
        arr(A0, { tones: leaves, hot: [2], range: { from: 3, to: 6, label: 'leaves' } }),
      ],
      panel: [
        { label: 'leaves', sub: 'index 3–6', value: 4 },
        { label: 'start', sub: '⌊7 / 2⌋ − 1', value: 2, hot: true },
      ],
    },
    {
      title: 'Sift down 7',
      tag: 'Swap',
      body: [
        'At index 2, the value 7 has children 1 and 3. The smaller child is 1, and 1 < 7, so they swap.',
        '**Sift-down** moves a too-big value down toward the leaves, always trading with the smaller child.',
      ],
      lines: [3, 6, 8],
      scene: [
        tree(A1, { tones: { 3: 'dim', 4: 'dim', 2: 'blush', 5: 'accent' }, edges: { 5: 'accent' } }),
        arr(A1, { tones: { 3: 'dim', 4: 'dim', 2: 'blush' }, hot: [5], pointers: [{ i: 2, label: 'i' }, { i: 5, label: 'moved', tone: 'accent' }] }),
      ],
      panel: [
        { label: 'i', sub: 'value was 7', value: 2 },
        { label: 'children', sub: 'index 5, 6', value: '1, 3' },
        { label: 'swaps', sub: 'so far', value: 1, hot: true },
      ],
    },
    {
      title: 'Sift down 5',
      tag: 'Swap',
      body: [
        'Index 1 holds 5, with children 2 and 4. The smaller is 2, so 5 and 2 swap.',
        'Now index 1 roots a correct little heap, just like index 2 does.',
      ],
      lines: [2, 3, 6, 8],
      scene: [
        tree(A2, { tones: { 1: 'blush', 3: 'accent' }, edges: { 3: 'accent' } }),
        arr(A2, { tones: { 1: 'blush' }, hot: [3], pointers: [{ i: 1, label: 'i' }, { i: 3, label: 'moved', tone: 'accent' }] }),
      ],
      panel: [
        { label: 'i', sub: 'value was 5', value: 1 },
        { label: 'children', sub: 'index 3, 4', value: '2, 4' },
        { label: 'swaps', sub: 'so far', value: 2, hot: true },
      ],
    },
    {
      title: 'Sift down 9 one level',
      tag: 'Swap',
      body: [
        'Last stop, index 0. The root 9 sees children 2 and 1. The smaller is 1, so 9 drops to index 2.',
        'But 9 is still bigger than its new children, so the loop is not done yet.',
      ],
      lines: [3, 6, 8, 9],
      scene: [
        tree(A3, { tones: { 0: 'blush', 2: 'accent', 5: 'blush', 6: 'blush' }, edges: { 2: 'accent' } }),
        arr(A3, { tones: { 0: 'blush', 5: 'blush', 6: 'blush' }, hot: [2], pointers: [{ i: 2, label: 'i', tone: 'accent' }] }),
      ],
      panel: [
        { label: 'i', sub: 'after one swap', value: 2 },
        { label: 'children', sub: 'index 5, 6', value: '7, 3' },
        { label: 'swaps', sub: 'so far', value: 3, hot: true },
      ],
    },
    {
      title: 'Keep sinking to a leaf',
      tag: 'Swap',
      body: [
        'At index 2, 9 sees children 7 and 3. It swaps with 3 and lands on a leaf, so sift-down stops.',
        'A value can sink several levels, but only the root can sink this far.',
      ],
      lines: [6, 8, 9],
      scene: [
        tree(A4, { tones: { 2: 'blush', 6: 'accent' }, edges: { 2: 'accent', 6: 'accent' } }),
        arr(A4, { tones: { 2: 'blush' }, hot: [6], pointers: [{ i: 6, label: 'i', tone: 'accent' }] }),
      ],
      panel: [
        { label: 'i', sub: 'a leaf now', value: 6 },
        { label: 'swaps', sub: 'total', value: 4, hot: true },
      ],
    },
    {
      title: 'A valid min-heap',
      tag: 'Result',
      body: [
        'The array now reads 1 2 3 5 4 7 9. Every parent is ≤ its children, and the minimum 1 is at the root.',
        'It took just 4 swaps for 7 values.',
      ],
      lines: [1, 2, 3],
      scene: [tree(A4, { tones: { 0: 'mint' }, tags: { 0: 'min' } }), arr(A4, { tones: { 0: 'mint' } })],
      panel: [
        { label: 'heap', sub: 'level by level', value: '1 2 3 5 4 7 9' },
        { label: 'swaps', sub: 'total', value: 4, hot: true },
      ],
    },
    {
      title: 'Why it is only O(n)',
      tag: 'Cost',
      body: [
        'A node can sink at most as many levels as it has below it. Half the nodes are leaves and sink 0. A quarter sink at most 1, an eighth at most 2, and so on.',
        'Add it up and the total is less than n swaps, so bottom-up heapify is **O(n)**, beating n inserts at O(n log n). Space is O(1) extra.',
      ],
      lines: [2, 3],
      scene: [
        tree(A4, { tones: { 0: 'dark', 1: 'blush', 2: 'blush' }, tags: { 0: '≤ 2 down', 1: '≤ 1', 2: '≤ 1', 3: '0', 4: '0', 5: '0', 6: '0' } }),
        arr(A4, { tones: { 0: 'dark', 1: 'blush', 2: 'blush' } }),
      ],
      panel: [
        { label: 'leaves', sub: 'sink 0', value: 4 },
        { label: 'middle', sub: 'sink ≤ 1', value: 2 },
        { label: 'root', sub: 'sinks ≤ 2', value: 1 },
        { label: 'build', sub: 'total work', value: 'O(n)', hot: true },
      ],
    },
  ],
}
