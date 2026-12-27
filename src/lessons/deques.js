// Deques: pushBack 5, 8; pushFront 2, 9; popBack; popFront. Seven slots, starting in the middle.
const G = { v: '', tone: 'ghost' }
const N = 7
const dq = (front, vals, extra = {}) => {
  const cells = Array.from({ length: N }, (_, i) => (i >= front && i < front + vals.length ? vals[i - front] : G))
  const pointers = vals.length ? [{ i: front, label: 'front' }, { i: front + vals.length - 1, label: 'back' }] : []
  return { type: 'array', id: 'd', title: 'deque', cells, pointers, ...extra }
}
const outL = (v, text) => [
  { type: 'block', id: 'outL', at: [-150, 60], v, w: 40, h: 18, tone: 'blush' },
  { type: 'tag', id: 'outLt', at: [-130, 60], z: 18, text, tone: 'quiet', dx: -20, dy: -34 },
]
const outR = (v, text) => [
  { type: 'block', id: 'outR', at: [400, 60], v, w: 40, h: 18, tone: 'blush' },
  { type: 'tag', id: 'outRt', at: [420, 60], z: 18, text, tone: 'quiet', dx: 20, dy: -34 },
]

export default {
  panelTitle: 'Deque',
  code: [
    'front ← 3, back ← 2          // empty: back < front',
    'pushBack(d, x):',
    '    back ← back + 1;  d[back] ← x',
    'pushFront(d, x):',
    '    front ← front − 1;  d[front] ← x',
    'popBack(d):',
    '    x ← d[back];  back ← back − 1;  return x',
    'popFront(d):',
    '    x ← d[front];  front ← front + 1;  return x',
  ],
  steps: [
    {
      title: 'A queue with two doors',
      tag: 'Concept',
      body: [
        'A **deque** (say "deck", short for double-ended queue) lets you add and remove at both ends: front and back.',
        'We use 7 slots and start in the middle, so there is room to grow either way. It begins empty.',
      ],
      picture: 'A train carriage with doors at both ends: people can board or leave from either side.',
      lines: [1],
      scene: [dq(3, [])],
      panel: [
        { label: 'size', sub: 'items stored', value: 0 },
        { label: 'front', sub: 'first slot used', value: 3 },
        { label: 'back', sub: 'last slot used', value: 2 },
      ],
    },
    {
      title: 'pushBack 5, then 8',
      tag: 'Push back',
      body: ['**pushBack** works like a queue enqueue: `back` steps right and the value goes there. 5 lands in slot 3, then 8 in slot 4.'],
      lines: [2, 3],
      scene: [dq(3, [5, 8], { hot: [3, 4] })],
      panel: [
        { label: 'size', sub: 'items stored', value: 2 },
        { label: 'front', sub: 'slot', value: 3 },
        { label: 'back', sub: 'slot', value: 4, hot: true },
      ],
    },
    {
      title: 'pushFront 2',
      tag: 'Push front',
      body: [
        '**pushFront** is the mirror image: `front` steps left and the value goes there. 2 lands in slot 2, ahead of 5.',
        'Nothing else moves, so this is **O(1)** as well.',
      ],
      lines: [4, 5],
      scene: [dq(2, [2, 5, 8], { hot: [2] })],
      panel: [
        { label: 'size', sub: 'items stored', value: 3 },
        { label: 'front', sub: 'slot', value: 2, hot: true },
        { label: 'back', sub: 'slot', value: 4 },
      ],
    },
    {
      title: 'pushFront 9',
      tag: 'Push front',
      body: ['9 goes in front of 2, into slot 1. Reading front to back, the deque is 9, 2, 5, 8.'],
      lines: [4, 5],
      scene: [dq(1, [9, 2, 5, 8], { hot: [1], range: { from: 1, to: 4, label: 'in use' } })],
      panel: [
        { label: 'size', sub: 'items stored', value: 4 },
        { label: 'front', sub: 'slot', value: 1, hot: true },
        { label: 'back', sub: 'slot', value: 4 },
      ],
    },
    {
      title: 'popBack returns 8',
      tag: 'Pop back',
      body: ['**popBack** takes the value at `back` and steps `back` left. Out comes 8, the newest item at the back, just like a stack pop.'],
      lines: [6, 7],
      scene: [dq(1, [9, 2, 5], { range: { from: 1, to: 3, label: 'in use' } }), ...outR(8, 'popBack → 8')],
      panel: [
        { label: 'x', sub: 'popped', value: 8, hot: true },
        { label: 'size', sub: 'items stored', value: 3 },
        { label: 'back', sub: 'slot', value: 3 },
      ],
    },
    {
      title: 'popFront returns 9',
      tag: 'Pop front',
      body: ['**popFront** takes the value at `front` and steps `front` right. Out comes 9, just like a queue dequeue. What is left: 2, 5.'],
      lines: [8, 9],
      scene: [dq(2, [2, 5], { range: { from: 2, to: 3, label: 'in use' } }), ...outL(9, 'popFront → 9')],
      panel: [
        { label: 'x', sub: 'popped', value: 9, hot: true },
        { label: 'size', sub: 'items stored', value: 2 },
        { label: 'front', sub: 'slot', value: 2 },
      ],
    },
    {
      title: 'Stack and queue in one',
      tag: 'Concept',
      body: [
        'Use only the back and you have a **stack**. Push at the back and pop at the front and you have a queue. A deque does both, and more.',
        'Real deques do not run out of room at slot 0 or slot 6: they let `front` and `back` wrap around with modulo, exactly like a circular buffer, and grow the array when it fills.',
      ],
      lines: [3, 7, 9],
      scene: [dq(2, [2, 5], { range: { from: 2, to: 3, label: 'in use' } })],
      panel: [
        { label: 'stack', sub: 'back only', value: 'push/pop' },
        { label: 'queue', sub: 'back in, front out', value: 'FIFO' },
      ],
    },
    {
      title: 'Four O(1) operations',
      tag: 'Result',
      body: [
        'pushFront, pushBack, popFront and popBack each move one index and touch one slot: all **O(1)**. Space is O(n).',
        'Deques power sliding-window problems, undo with a size limit, and work-stealing schedulers. The monotonic queue lesson leans on one.',
      ],
      lines: [2, 4, 6, 8],
      scene: [dq(2, [2, 5], { hot: [2, 3] })],
      panel: [
        { label: 'push either end', sub: 'time', value: 'O(1)' },
        { label: 'pop either end', sub: 'time', value: 'O(1)' },
        { label: 'space', sub: 'n items', value: 'O(n)' },
      ],
    },
  ],
}
