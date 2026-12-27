// Monotonic queue: sliding window maximum of [3, 1, 2, 0, 4] with window size k = 3.
const a = [3, 1, 2, 0, 4]
const G = { v: '', tone: 'ghost' }
const inp = (i, extra = {}) => {
  const L = { type: 'array', id: 'a', title: 'input', cells: a, ...extra }
  if (i !== null) {
    L.hot = [i]
    L.pointers = [{ i, label: 'i', tone: 'accent' }]
    const from = Math.max(0, i - 2)
    if (i > 0) L.range = { from, to: i, label: 'window' }
  }
  return L
}
// deque of indices, drawn as 3 slots showing values; labels give the index
const dq = (idx, extra = {}) => ({
  type: 'array', id: 'd', title: 'deque', at: [330, -10],
  cells: [0, 1, 2].map((k) => (k < idx.length ? a[idx[k]] : G)),
  labels: [0, 1, 2].map((k) => (k < idx.length ? `i${idx[k]}` : '')),
  pointers: idx.length ? [{ i: 0, label: 'front' }] : [],
  ...extra,
})
const out = (vals, newly = null) => ({
  type: 'array', id: 'o', title: 'max', at: [0, 150],
  cells: vals.map((v, k) => (v === null ? { v: '?', tone: 'ghost' } : k === newly ? { v, tone: 'mint' } : v)),
  labels: ['0–2', '1–3', '2–4'],
})
const note = (text, tone = 'quiet') => ({ type: 'tag', id: 'note', at: [420, 80], z: 0, text, tone, dx: 0, dy: 40 })

export default {
  panelTitle: 'Window',
  code: [
    'windowMax(a, k):',
    '    d ← empty deque           // indices, values decreasing',
    '    for i from 0 to n − 1:',
    '        if d not empty and front(d) ≤ i − k:',
    '            popFront(d)           // slid out of the window',
    '        while d not empty and a[back(d)] ≤ a[i]:',
    '            popBack(d)            // can never be the max now',
    '        pushBack(d, i)',
    '        if i ≥ k − 1:',
    '            output a[front(d)]',
  ],
  steps: [
    {
      title: 'Max of every window',
      tag: 'Concept',
      body: [
        'Slide a window of size **k = 3** across `[3, 1, 2, 0, 4]` and report the largest value each time. There are 3 windows: indices 0–2, 1–3 and 2–4.',
        'Rescanning each window costs O(n·k). A **monotonic queue** does it in one pass: a deque of indices whose values only decrease from front to back, so the front is always the current max.',
      ],
      picture: 'A podium that only keeps contenders: anyone beaten by a newer, taller arrival steps off for good.',
      lines: [1, 2],
      scene: [inp(null), dq([]), out([null, null, null])],
      panel: [
        { label: 'k', sub: 'window size', value: 3 },
        { label: 'windows', sub: 'n − k + 1', value: 3 },
      ],
    },
    {
      title: 'i = 0: push 3',
      tag: 'Push',
      body: ['The deque is empty, so index 0 (value 3) goes in at the back. It is also the front. The window is not full yet, so nothing is output.'],
      lines: [3, 8],
      scene: [inp(0), dq([0], { hot: [0] }), out([null, null, null])],
      panel: [
        { label: 'a[i]', sub: 'i = 0', value: 3, hot: true },
        { label: 'deque', sub: 'indices', value: '0' },
      ],
    },
    {
      title: 'i = 1: 1 waits behind 3',
      tag: 'Push',
      body: [
        '1 is smaller than the back value 3, so nothing gets popped. Index 1 joins at the back.',
        'Why keep it? Once 3 leaves the window, 1 might become the max.',
      ],
      lines: [6, 8],
      scene: [inp(1), dq([0, 1], { hot: [1] }), out([null, null, null])],
      panel: [
        { label: 'a[i]', sub: 'i = 1', value: 1, hot: true },
        { label: 'deque', sub: 'values', value: '3, 1' },
      ],
    },
    {
      title: 'i = 2: 2 pops 1, max 3',
      tag: 'Pop back',
      body: [
        '2 beats the back value 1. Index 1 is older and smaller, so it can **never** be a window max again: pop it from the back. 2 does not beat 3, so stop and push index 2.',
        'Now the first window (0–2) is complete. Its max is the front value: **3**.',
      ],
      lines: [6, 7, 8, 9, 10],
      scene: [inp(2), dq([0, 2], { hot: [1] }), out([3, null, null], 0), note('pop back: 1')],
      panel: [
        { label: 'a[i]', sub: 'i = 2', value: 2, hot: true },
        { label: 'deque', sub: 'values', value: '3, 2' },
        { label: 'max', sub: 'window 0–2', value: 3 },
      ],
    },
    {
      title: 'i = 3: 3 expires, max 2',
      tag: 'Pop front',
      body: [
        'The window is now 1–3, so index 0 has slid out. The front holds index 0 and 0 ≤ i − k = 0, so it is **expired**: pop it from the front.',
        '0 is smaller than the back value 2, so index 3 is pushed. The front value is 2, the max of window 1–3.',
      ],
      lines: [4, 5, 8, 10],
      scene: [inp(3), dq([2, 3], { hot: [1] }), out([3, 2, null], 1), note('pop front: i0 expired', 'accent')],
      panel: [
        { label: 'a[i]', sub: 'i = 3', value: 0, hot: true },
        { label: 'deque', sub: 'values', value: '2, 0' },
        { label: 'max', sub: 'window 1–3', value: 2 },
      ],
    },
    {
      title: 'i = 4: 4 clears all, max 4',
      tag: 'Pop back',
      body: [
        'Index 2 is still inside window 2–4, so nothing expires. But 4 beats the back value 0, then the next back value 2: both are popped.',
        'Index 4 is pushed alone. The max of window 2–4 is **4**.',
      ],
      lines: [6, 7, 8, 10],
      scene: [inp(4), dq([4], { hot: [0] }), out([3, 2, 4], 2), note('pop back: 0, then 2')],
      panel: [
        { label: 'a[i]', sub: 'i = 4', value: 4, hot: true },
        { label: 'deque', sub: 'values', value: '4' },
        { label: 'max', sub: 'window 2–4', value: 4 },
      ],
    },
    {
      title: 'One pass, O(n)',
      tag: 'Result',
      body: [
        'The window maxima are `[3, 2, 4]`. Every index enters the deque once and leaves at most once, from one end or the other, so the total work is **O(n)** no matter how big k is.',
        'The deque never holds more than k indices, so extra space is O(k).',
      ],
      lines: [3, 10],
      scene: [inp(null), dq([4]), out([3, 2, 4])],
      panel: [
        { label: 'max', sub: 'per window', value: '3 2 4', hot: true },
        { label: 'time', sub: 'amortised', value: 'O(n)' },
        { label: 'space', sub: 'deque', value: 'O(k)' },
      ],
    },
  ],
}
