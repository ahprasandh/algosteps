// Top-K: keep the 3 largest values of a stream in a min-heap of size 3.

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

const S = [5, 12, 3, 8, 15, 7, 10]
const tree = (a, o = {}) => heapTree('t', a, { title: 'heap (k = 3)', S: 60, at: [0, 0], ...o })
const stream = (seen, x, o = {}) => ({
  type: 'array', id: 's', at: [-170, 190], title: 'stream', cells: S,
  range: seen > 0 ? { from: 0, to: seen - 1, label: 'seen' } : undefined,
  hot: x === undefined ? [] : [x],
  pointers: x === undefined ? [] : [{ i: x, label: 'x', tone: 'accent' }], ...o,
})
const out = (a) => ({ type: 'array', id: 'o', at: [170, -40], title: 'dropped', index: false, cells: a.length ? a : [{ v: '', tone: 'ghost' }] })

export default {
  panelTitle: 'Top 3',
  code: [
    'topK(stream, k):',
    '    h ← empty min-heap',
    '    for x in stream:',
    '        if h.size < k: h.insert(x)',
    '        else if x > h.peek():',
    '            h[0] ← x            // evict the smallest',
    '            siftDown(h, 0)',
    '        // else: x is too small, ignore it',
    '    return h                   // the k largest',
  ],
  steps: [
    {
      title: 'Keep only the best three',
      tag: 'Concept',
      body: [
        'Values arrive one at a time: 5, 12, 3, 8, 15, 7, 10. We want the **3 largest**, without storing or sorting everything.',
        'The trick sounds backwards: keep the current top 3 in a **min-heap**. Its root is the weakest member, the one to kick out first.',
      ],
      picture: 'A podium with three spots: a newcomer only gets on by beating whoever stands lowest.',
      lines: [1, 2],
      scene: [tree([]), { type: 'block', id: 'empty', at: [0, 0], w: 30, h: 16, v: '', tone: 'ghost' }, stream(0, 0), out([])],
      panel: [
        { label: 'k', sub: 'how many to keep', value: 3 },
        { label: 'heap', sub: 'size', value: 0, hot: true },
      ],
    },
    {
      title: 'Fill the first k slots',
      tag: 'Insert',
      body: [
        'While the heap has fewer than 3 values, just insert. After 5, 12 and 3 (3 sifts up past 5) the heap holds 3, 12, 5.',
        'The root, 3, is the smallest of the three we are keeping.',
      ],
      lines: [3, 4],
      scene: [tree([3, 12, 5], { tones: { 0: 'accent' }, tags: { 0: 'weakest' } }), stream(3), out([])],
      panel: [
        { label: 'heap', sub: 'size', value: 3 },
        { label: 'root', sub: 'bar to beat', value: 3, hot: true },
      ],
    },
    {
      title: '8 beats the root',
      tag: 'Compare',
      body: [
        '8 arrives. It is bigger than the root 3, so it deserves a spot. 3 is evicted and 8 takes its place at the root.',
        'The size stays at 3, but now the root may be too big for the heap rule.',
      ],
      lines: [5, 6],
      scene: [tree([8, 12, 5], { tones: { 0: 'accent' }, tags: { 0: 'new' } }), stream(3, 3), out([3])],
      panel: [
        { label: 'x', sub: 'incoming', value: 8, hot: true },
        { label: 'evicted', sub: 'old root', value: 3 },
      ],
    },
    {
      title: 'Sift down to fix it',
      tag: 'Swap',
      body: [
        '8 is larger than its child 5, so they swap. Now 5 is the root, the new bar a value must beat to get in.',
        'With a heap of size k, this takes at most **log k** swaps.',
      ],
      lines: [7],
      scene: [tree([5, 12, 8], { tones: { 0: 'blush', 2: 'accent' }, tags: { 0: 'weakest' }, edges: { 2: 'accent' } }), stream(3, 3), out([3])],
      panel: [
        { label: 'root', sub: 'bar to beat', value: 5, hot: true },
        { label: 'kept', sub: 'top 3 so far', value: '5 12 8' },
      ],
    },
    {
      title: '15 pushes out 5',
      tag: 'Compare',
      body: [
        '15 > 5, so 5 is evicted. 15 lands at the root, then sinks below its smaller child 8.',
        'The heap now holds 8, 12, 15 with 8 on top.',
      ],
      lines: [5, 6, 7],
      scene: [tree([8, 12, 15], { tones: { 0: 'blush', 2: 'accent' }, tags: { 0: 'weakest' }, edges: { 2: 'accent' } }), stream(4, 4), out([3, 5])],
      panel: [
        { label: 'x', sub: 'incoming', value: 15 },
        { label: 'evicted', sub: 'old root', value: 5 },
        { label: 'root', sub: 'bar to beat', value: 8, hot: true },
      ],
    },
    {
      title: '7 is not good enough',
      tag: 'Compare',
      body: [
        '7 is smaller than the root 8. If it cannot beat the weakest of our top 3, it cannot be in the top 3. It is ignored.',
        'This single comparison with the root, **O(1)**, is what makes the min-heap the right choice.',
      ],
      lines: [5, 8],
      scene: [tree([8, 12, 15], { tones: { 0: 'accent' }, tags: { 0: '7 < 8' } }), stream(5, 5), out([3, 5, 7])],
      panel: [
        { label: 'x', sub: 'incoming', value: 7, hot: true },
        { label: 'root', sub: 'bar to beat', value: 8 },
      ],
    },
    {
      title: '10 replaces 8',
      tag: 'Compare',
      body: [
        'Last value: 10 > 8, so 8 is evicted and 10 takes the root.',
        '10 is already smaller than both children, 12 and 15, so no swaps are needed.',
      ],
      lines: [5, 6, 7],
      scene: [tree([10, 12, 15], { tones: { 0: 'accent' }, tags: { 0: 'new' } }), stream(6, 6), out([3, 5, 7, 8])],
      panel: [
        { label: 'x', sub: 'incoming', value: 10, hot: true },
        { label: 'evicted', sub: 'old root', value: 8 },
      ],
    },
    {
      title: 'The top three',
      tag: 'Result',
      body: [
        'The heap holds **10, 12, 15**: the 3 largest values. As a bonus, the root 10 is exactly the 3rd largest.',
        'Each of the n values costs at most O(log k), so the total is **O(n log k)** time and only **O(k)** memory, however long the stream runs.',
      ],
      lines: [9],
      scene: [tree([10, 12, 15], { tones: { 0: 'mint', 1: 'mint', 2: 'mint' }, tags: { 0: '3rd largest' } }), stream(7, undefined, { tones: { 1: 'mint', 4: 'mint', 6: 'mint' } }), out([3, 5, 7, 8])],
      panel: [
        { label: 'top 3', sub: 'answer', value: '10 12 15', hot: true },
        { label: 'time', sub: 'n values', value: 'O(n log k)' },
        { label: 'space', sub: 'heap only', value: 'O(k)' },
      ],
    },
  ],
}
