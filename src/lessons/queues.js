// Queues: enqueue 5, 3, 9, 1, dequeue twice, enqueue 6, in a 6-slot array with front/back indices.
const G = { v: '', tone: 'ghost' }
const q = (slots, front, back, extra = {}) => {
  const pointers = []
  if (back >= front) {
    pointers.push({ i: front, label: 'front' })
    pointers.push({ i: back, label: 'back' })
  }
  return { type: 'array', id: 'q', title: 'queue', cells: slots.map((v) => (v === null ? G : v)), pointers, ...extra }
}
const out = (v) => ({ type: 'block', id: 'out', at: [-150, 60], v, w: 40, h: 18, tone: 'blush' })
const outTag = (text) => ({ type: 'tag', id: 'outt', at: [-130, 60], z: 18, text, tone: 'quiet', dx: -20, dy: -34 })

export default {
  panelTitle: 'Queue',
  code: [
    'front ← 0, back ← −1          // empty',
    'enqueue(q, x):',
    '    back ← back + 1',
    '    q[back] ← x',
    'dequeue(q):',
    '    if front > back: error "empty"',
    '    x ← q[front]',
    '    front ← front + 1',
    '    return x',
  ],
  steps: [
    {
      title: 'First in, first out',
      tag: 'Concept',
      body: [
        'A **queue** adds items at one end (the back) and removes them from the other end (the front). Whoever arrived first leaves first: **FIFO**.',
        'Here it lives in an array of 6 slots. `front` marks the oldest item and `back` the newest. All slots start empty.',
      ],
      picture: 'A line at a coffee counter: you join at the back and get served at the front.',
      lines: [1],
      scene: [q([null, null, null, null, null, null], 0, -1)],
      panel: [
        { label: 'front', sub: 'oldest item', value: 0 },
        { label: 'back', sub: 'newest item', value: -1 },
        { label: 'size', sub: 'back − front + 1', value: 0 },
      ],
    },
    {
      title: 'Enqueue 5',
      tag: 'Enqueue',
      body: [
        '**Enqueue** moves `back` one slot right and writes the value there. 5 goes into slot 0.',
        'With a single item, `front` and `back` point at the same slot.',
      ],
      lines: [2, 3, 4],
      scene: [q([5, null, null, null, null, null], 0, 0, { hot: [0] })],
      panel: [
        { label: 'front', sub: 'oldest item', value: 0 },
        { label: 'back', sub: 'newest item', value: 0, hot: true },
        { label: 'size', sub: 'items waiting', value: 1 },
      ],
    },
    {
      title: 'Enqueue 3 and 9',
      tag: 'Enqueue',
      body: ['Two more arrivals: 3 lands in slot 1 and 9 in slot 2. Each one only bumps `back`, so enqueue is **O(1)**.'],
      lines: [3, 4],
      scene: [q([5, 3, 9, null, null, null], 0, 2, { hot: [1, 2] })],
      panel: [
        { label: 'front', sub: 'oldest item', value: 0 },
        { label: 'back', sub: 'newest item', value: 2, hot: true },
        { label: 'size', sub: 'items waiting', value: 3 },
      ],
    },
    {
      title: 'Enqueue 1',
      tag: 'Enqueue',
      body: ['1 joins at slot 3. The queue now holds 5, 3, 9, 1 from front to back.'],
      lines: [3, 4],
      scene: [q([5, 3, 9, 1, null, null], 0, 3, { hot: [3], range: { from: 0, to: 3, label: 'waiting' } })],
      panel: [
        { label: 'front', sub: 'oldest item', value: 0 },
        { label: 'back', sub: 'newest item', value: 3, hot: true },
        { label: 'size', sub: 'items waiting', value: 4 },
      ],
    },
    {
      title: 'Dequeue returns 5',
      tag: 'Dequeue',
      body: [
        '**Dequeue** reads the value at `front` and moves `front` one slot right. Out comes 5, the first value we put in.',
        'No other item moves. We just stop looking at slot 0, so this is **O(1)** too.',
      ],
      lines: [5, 7, 8, 9],
      scene: [q([null, 3, 9, 1, null, null], 1, 3, { range: { from: 1, to: 3, label: 'waiting' } }), out(5), outTag('dequeued 5')],
      panel: [
        { label: 'x', sub: 'dequeued', value: 5, hot: true },
        { label: 'front', sub: 'oldest item', value: 1 },
        { label: 'size', sub: 'items waiting', value: 3 },
      ],
    },
    {
      title: 'Dequeue returns 3',
      tag: 'Dequeue',
      body: ['Next in line is 3, so the second dequeue returns 3 and `front` moves to slot 2.'],
      lines: [7, 8, 9],
      scene: [q([null, null, 9, 1, null, null], 2, 3, { range: { from: 2, to: 3, label: 'waiting' } }), out(3), outTag('dequeued 3')],
      panel: [
        { label: 'x', sub: 'dequeued', value: 3, hot: true },
        { label: 'front', sub: 'oldest item', value: 2 },
        { label: 'size', sub: 'items waiting', value: 2 },
      ],
    },
    {
      title: 'Enqueue 6',
      tag: 'Enqueue',
      body: ['6 joins at the back in slot 4. The queue is now 9, 1, 6: the order of arrival is kept exactly.'],
      lines: [3, 4],
      scene: [q([null, null, 9, 1, 6, null], 2, 4, { hot: [4], range: { from: 2, to: 4, label: 'waiting' } })],
      panel: [
        { label: 'front', sub: 'oldest item', value: 2 },
        { label: 'back', sub: 'newest item', value: 4, hot: true },
        { label: 'size', sub: 'items waiting', value: 3 },
      ],
    },
    {
      title: 'O(1), but slots leak',
      tag: 'Result',
      body: [
        'Enqueue and dequeue are both **O(1)**, and the queue uses O(n) space for n items.',
        'Notice slots 0 and 1: they are free again, but `front` has already moved past them and this array never reuses them. Letting the indices wrap around fixes that, which is the **circular buffer** in the next lesson.',
      ],
      lines: [3, 8],
      scene: [q([null, null, 9, 1, 6, null], 2, 4, { tones: { 0: 'dim', 1: 'dim' }, cells: [{ v: '', tone: 'dim' }, { v: '', tone: 'dim' }, 9, 1, 6, G], range: { from: 2, to: 4, label: 'waiting' } })],
      panel: [
        { label: 'enqueue', sub: 'time', value: 'O(1)' },
        { label: 'dequeue', sub: 'time', value: 'O(1)' },
        { label: 'wasted', sub: 'slots 0–1', value: 2, hot: true },
      ],
    },
  ],
}
