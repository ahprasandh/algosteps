// Heap sort: build a max-heap in the array, then keep swapping the root into the growing sorted tail.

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

const N = 6
const tree = (a, o = {}) => heapTree('t', a, { title: 'heap part', ...o })
// whole array; the last `sorted` cells are the finished tail
const arr = (a, sorted = 0, o = {}) => {
  const tones = {}
  for (let i = N - sorted; i < N; i++) tones[i] = 'dark'
  return {
    type: 'array', id: 'a', at: [-150, 230], title: 'array', cells: a,
    range: sorted ? { from: N - sorted, to: N - 1, label: 'sorted' } : undefined,
    ...o, tones: { ...tones, ...(o.tones || {}) },
  }
}

export default {
  panelTitle: 'Heap sort',
  code: [
    'heapSort(a):',
    '    buildMaxHeap(a)              // largest at a[0]',
    '    for end from n − 1 down to 1:',
    '        swap a[0], a[end]        // max joins the sorted tail',
    '        siftDown(a, 0, end)      // heap is a[0 .. end − 1]',
  ],
  steps: [
    {
      title: 'Sorting with a heap',
      tag: 'Concept',
      body: [
        'We want to sort 5 2 8 1 9 4 in place. A **max-heap** always has the largest value at the root, ready to grab.',
        'So: grab the max, park it at the end, repeat. The array will hold both the shrinking heap and the growing sorted part.',
      ],
      picture: 'Picking the tallest kid from a group again and again to line up a class photo, back row first.',
      lines: [1],
      scene: [tree([5, 2, 8, 1, 9, 4]), arr([5, 2, 8, 1, 9, 4])],
      panel: [
        { label: 'n', sub: 'values', value: 6 },
        { label: 'sorted', sub: 'so far', value: 0, hot: true },
      ],
    },
    {
      title: 'Build a max-heap',
      tag: 'Build',
      body: [
        'First heapify bottom-up, exactly like building a min-heap but with the comparison flipped: each parent must be **≥** its children.',
        '2 sinks below 9, then 5 sinks below 9. The array becomes 9 5 8 1 2 4, with 9 at the root. This costs O(n).',
      ],
      lines: [2],
      scene: [tree([9, 5, 8, 1, 2, 4], { tones: { 0: 'accent' }, tags: { 0: 'max' } }), arr([9, 5, 8, 1, 2, 4], 0, { hot: [0] })],
      panel: [
        { label: 'max', sub: 'at index 0', value: 9, hot: true },
        { label: 'heap', sub: 'size', value: 6 },
      ],
    },
    {
      title: 'Swap the max to the end',
      tag: 'Swap',
      body: [
        'Swap the root 9 with the last heap slot, index 5. Now 9 is in its final place, and the heap shrinks to 5 values.',
        'The value 4 that came up to the root is too small for that spot.',
      ],
      lines: [3, 4],
      scene: [tree([4, 5, 8, 1, 2], { tones: { 0: 'accent' }, tags: { 0: 'too small' } }), arr([4, 5, 8, 1, 2, 9], 1, { hot: [0] })],
      panel: [
        { label: 'end', sub: 'slot filled', value: 5 },
        { label: 'heap', sub: 'size', value: 5 },
        { label: 'sorted', sub: 'so far', value: 1, hot: true },
      ],
    },
    {
      title: 'Sift down to repair',
      tag: 'Swap',
      body: [
        '**Sift-down** swaps 4 with its larger child, 8. At index 2 it has no children left inside the heap, so it stops.',
        'The next largest value, 8, is now on top.',
      ],
      lines: [5],
      scene: [
        tree([8, 5, 4, 1, 2], { tones: { 2: 'accent', 0: 'blush' }, tags: { 0: 'max' }, edges: { 2: 'accent' } }),
        arr([8, 5, 4, 1, 2, 9], 1, { hot: [2], tones: { 0: 'blush' } }),
      ],
      panel: [
        { label: 'max', sub: 'at index 0', value: 8, hot: true },
        { label: 'heap', sub: 'size', value: 5 },
      ],
    },
    {
      title: 'Round two: park 8',
      tag: 'Swap',
      body: [
        'Swap 8 with index 4, then sift the new root 2 down: it trades with its larger child 5.',
        'The array is 5 2 4 1 | 8 9. The sorted tail grows from the right by one value per round.',
      ],
      lines: [3, 4, 5],
      scene: [tree([5, 2, 4, 1], { tones: { 1: 'accent', 0: 'blush' }, tags: { 0: 'max' }, edges: { 1: 'accent' } }), arr([5, 2, 4, 1, 8, 9], 2, { hot: [1], tones: { 0: 'blush' } })],
      panel: [
        { label: 'heap', sub: 'size', value: 4 },
        { label: 'sorted', sub: 'so far', value: 2, hot: true },
      ],
    },
    {
      title: 'Round three: park 5',
      tag: 'Swap',
      body: [
        'Swap 5 with index 3. The new root 1 sinks below its larger child 4.',
        'The array is 4 2 1 | 5 8 9. Only three values are left in the heap.',
      ],
      lines: [3, 4, 5],
      scene: [tree([4, 2, 1], { tones: { 2: 'accent', 0: 'blush' }, tags: { 0: 'max' }, edges: { 2: 'accent' } }), arr([4, 2, 1, 5, 8, 9], 3, { hot: [2], tones: { 0: 'blush' } })],
      panel: [
        { label: 'heap', sub: 'size', value: 3 },
        { label: 'sorted', sub: 'so far', value: 3, hot: true },
      ],
    },
    {
      title: 'The last rounds',
      tag: 'Swap',
      body: [
        'Park 4 (heap becomes 2 1 after one sift), then park 2. The single value left, 1, is the smallest, already at index 0.',
        'The array reads **1 2 4 5 8 9**, sorted without any second array.',
      ],
      lines: [3, 4, 5],
      scene: [tree([1], { tones: { 0: 'mint' }, tags: { 0: 'last' } }), arr([1, 2, 4, 5, 8, 9], 6, { tones: { 0: 'mint' } })],
      panel: [
        { label: 'heap', sub: 'size', value: 1 },
        { label: 'sorted', sub: 'all values', value: 6, hot: true },
      ],
    },
    {
      title: 'O(n log n), in place',
      tag: 'Result',
      body: [
        'Building takes O(n). Then each of the n rounds does one sift-down of at most log n levels, so heap sort is **O(n log n)**, even in the worst case.',
        'It needs only O(1) extra space. The catch: it is not stable, since long-distance swaps can reorder equal values.',
      ],
      lines: [1],
      scene: [tree([], { title: '' }), arr([1, 2, 4, 5, 8, 9], 6, { tones: { 0: 'mint', 1: 'mint', 2: 'mint', 3: 'mint', 4: 'mint', 5: 'mint' } })],
      panel: [
        { label: 'time', sub: 'every case', value: 'O(n log n)', hot: true },
        { label: 'space', sub: 'extra', value: 'O(1)' },
        { label: 'stable', sub: 'equal keys', value: 'no' },
      ],
    },
  ],
}
