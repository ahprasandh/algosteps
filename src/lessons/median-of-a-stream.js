// Median of a stream: a max-heap for the lower half, a min-heap for the upper half.

const heapTree = (id, a, { at = [0, 0], tones = {}, tags = {}, edges = {}, title, S = 90, dy = 80, base } = {}) => {
  const nodes = a.map((v, i) => {
    const d = Math.floor(Math.log2(i + 1)), p = i - (2 ** d - 1), span = 4 * S / 2 ** d
    return { id: 'v' + v, label: v, x: -2 * S + (p + 0.5) * span, y: d * dy, tone: tones[i] || base, tag: tags[i] }
  })
  const es = a.slice(1).map((v, k) => {
    const i = k + 1, par = (i - 1) >> 1
    return { from: 'v' + a[par], to: 'v' + v, tone: edges[i] }
  })
  return { type: 'graph', id, at, nodes, edges: es, title, titleAt: [0, 125] }
}

const S = [5, 15, 1, 3, 8, 7]
// Both heaps share one graph-node namespace (values are unique), but live in separate layers.
const low = (a, o = {}) => heapTree('lo', a, { at: [-150, 0], S: 50, dy: 70, title: 'low · max-heap', base: 'blush', ...o })
const high = (a, o = {}) => heapTree('hi', a, { at: [150, 0], S: 50, dy: 70, title: 'high · min-heap', ...o })
const med = (text) => ({ type: 'tag', id: 'm', at: [0, 20], text, tone: 'accent', dy: 0 })
const stream = (seen, x) => ({
  type: 'array', id: 's', at: [-130, 190], title: 'stream', cells: S,
  range: seen > 0 ? { from: 0, to: seen - 1, label: 'seen' } : undefined,
  hot: x === undefined ? [] : [x],
  pointers: x === undefined ? [] : [{ i: x, label: 'x', tone: 'accent' }],
})
const ghost = (id, at) => ({ type: 'block', id, at, w: 30, h: 16, v: '', tone: 'ghost' })

export default {
  panelTitle: 'Two heaps',
  code: [
    'add(x):',
    '    if low is empty or x ≤ low.peek(): low.insert(x)',
    '    else: high.insert(x)',
    '    if low.size > high.size + 1: high.insert(low.extract())',
    '    if high.size > low.size:     low.insert(high.extract())',
    'median():',
    '    if low.size > high.size: return low.peek()',
    '    return (low.peek() + high.peek()) / 2',
  ],
  steps: [
    {
      title: 'A middle that keeps moving',
      tag: 'Concept',
      body: [
        'Numbers arrive one by one: 5, 15, 1, 3, 8, 7. After each one we want the **median**, the middle value of everything seen so far.',
        'Sorting again after every number is slow. Instead, split the values into a lower half and an upper half, each kept in a heap.',
      ],
      picture: 'Two teams lined up facing each other: you only need to see the two people standing at the front.',
      lines: [],
      scene: [low([]), high([]), ghost('g1', [-150, 0]), ghost('g2', [150, 0]), stream(0, 0)],
      panel: [
        { label: 'low', sub: 'max-heap', value: 0 },
        { label: 'high', sub: 'min-heap', value: 0 },
      ],
    },
    {
      title: 'One value each side',
      tag: 'Insert',
      body: [
        '`low` is a **max-heap**, so its root is the biggest of the small half. `high` is a min-heap, so its root is the smallest of the big half.',
        '5 goes into low. 15 is bigger than 5, so it goes into high. The two roots face each other: the median is (5 + 15) / 2 = **10**.',
      ],
      lines: [2, 3, 8],
      scene: [
        low([5], { tags: { 0: 'max' } }), high([15], { tags: { 0: 'min' } }),
        med('median 10'), stream(2),
      ],
      panel: [
        { label: 'low', sub: 'size', value: 1 },
        { label: 'high', sub: 'size', value: 1 },
        { label: 'median', sub: '(5 + 15) / 2', value: 10, hot: true },
      ],
    },
    {
      title: '1 joins the low half',
      tag: 'Insert',
      body: [
        '1 ≤ 5, so it belongs in low. Now low has one extra value, which we allow.',
        'With an odd count, the median is simply the root of low: **5**.',
      ],
      lines: [2, 7],
      scene: [
        low([5, 1], { tones: { 1: 'accent' }, tags: { 0: 'max' } }), high([15], { tags: { 0: 'min' } }),
        med('median 5'), stream(2, 2),
      ],
      panel: [
        { label: 'low', sub: 'size', value: 2 },
        { label: 'high', sub: 'size', value: 1 },
        { label: 'median', sub: 'low root', value: 5, hot: true },
      ],
    },
    {
      title: '3 tips the balance',
      tag: 'Insert',
      body: [
        '3 ≤ 5, so it also goes into low. Now low holds 3 values and high only 1.',
        'The sides may differ by at most one, so we must **rebalance** before reading the median.',
      ],
      lines: [2, 4],
      scene: [
        low([5, 1, 3], { tones: { 2: 'accent', 0: 'dark' }, tags: { 0: 'too many' } }), high([15]),
        stream(3, 3),
      ],
      panel: [
        { label: 'low', sub: 'size', value: 3, hot: true },
        { label: 'high', sub: 'size', value: 1 },
        { label: 'gap', sub: 'allowed ≤ 1', value: 2 },
      ],
    },
    {
      title: 'Move the top across',
      tag: 'Rebalance',
      body: [
        'Pop the biggest value of low, 5, and push it into high. 5 becomes the new min of high, and 3 rises to the top of low.',
        'Sizes are 2 and 2, so the median is the average of the two roots: (3 + 5) / 2 = **4**.',
      ],
      lines: [4, 8],
      scene: [
        low([3, 1], { tags: { 0: 'max' } }), high([5, 15], { tones: { 0: 'accent' }, tags: { 0: 'min' } }),
        med('median 4'), stream(4),
      ],
      panel: [
        { label: 'low', sub: 'size', value: 2 },
        { label: 'high', sub: 'size', value: 2 },
        { label: 'median', sub: '(3 + 5) / 2', value: 4, hot: true },
      ],
    },
    {
      title: '8 goes high, 5 comes back',
      tag: 'Rebalance',
      body: [
        '8 > 3, so it goes into high, which now has 3 values against 2. high may not be bigger than low.',
        'So high gives its min, 5, back to low. Low is 5, 1, 3 and high is 8, 15. The median is low’s root: **5**.',
      ],
      lines: [3, 5, 7],
      scene: [
        low([5, 1, 3], { tones: { 0: 'accent' }, tags: { 0: 'max' } }), high([8, 15], { tags: { 0: 'min' } }),
        med('median 5'), stream(4, 4),
      ],
      panel: [
        { label: 'low', sub: 'size', value: 3 },
        { label: 'high', sub: 'size', value: 2 },
        { label: 'median', sub: 'low root', value: 5, hot: true },
      ],
    },
    {
      title: '7 evens it out',
      tag: 'Insert',
      body: [
        '7 > 5, so it goes into high, and sifts up past 8 to become the min. Sizes are 3 and 3, already balanced.',
        'Median = (5 + 7) / 2 = **6**. Check: sorted, the six values are 1 3 5 7 8 15, and the middle pair is 5 and 7.',
      ],
      lines: [3, 8],
      scene: [
        low([5, 1, 3], { tags: { 0: 'max' } }), high([7, 15, 8], { tones: { 0: 'accent' }, tags: { 0: 'min' } }),
        med('median 6'), stream(5, 5),
      ],
      panel: [
        { label: 'low', sub: 'size', value: 3 },
        { label: 'high', sub: 'size', value: 3 },
        { label: 'median', sub: '(5 + 7) / 2', value: 6, hot: true },
      ],
    },
    {
      title: 'Cheap at every step',
      tag: 'Result',
      body: [
        'Each new value costs at most a few heap operations, so adding is **O(log n)**. Reading the median only looks at two roots: **O(1)**.',
        'Memory is O(n), since every value is kept in one of the two heaps.',
      ],
      lines: [1, 6],
      scene: [
        low([5, 1, 3], { tones: { 0: 'mint' } }), high([7, 15, 8], { tones: { 0: 'mint' } }),
        med('median 6'), stream(6),
      ],
      panel: [
        { label: 'add', sub: 'insert + rebalance', value: 'O(log n)' },
        { label: 'median', sub: 'peek two roots', value: 'O(1)', hot: true },
        { label: 'space', sub: 'all values', value: 'O(n)' },
      ],
    },
  ],
}
