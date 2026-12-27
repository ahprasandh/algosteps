// Prefix sums: precompute running totals once, then answer any range-sum question with one subtraction.
const COS = Math.cos(Math.PI / 6)
// plan position for a layer shifted by (dx, dy) world units from the first layer
const shift = (dx, dy) => [(dx - dy) * COS, (dx + dy) / 2]
// P sits behind arr, shifted one cell left so P[i + 1] lines up with arr[i]
const P_AT = shift(-40, -110)

const vals = [3, 1, 4, 1, 5, 2]
const P = [0, 3, 4, 8, 9, 14, 16]
const g = { v: '', tone: 'ghost' }

const arr = (extra = {}) => ({ type: 'array', id: 'a', title: 'arr', cells: vals, ...extra })
const pre = (filled, extra = {}) => ({
  type: 'array', id: 'p', title: 'P', at: P_AT,
  cells: P.map((v, i) => (i < filled ? v : { ...g })),
  ...extra,
})

export default {
  panelTitle: 'Prefix sums',
  code: [
    'build(arr):',
    '    P[0] ← 0',
    '    for i from 0 to n − 1:',
    '        P[i + 1] ← P[i] + arr[i]',
    '',
    'rangeSum(l, r):            // arr[l] + … + arr[r]',
    '    return P[r + 1] − P[l]',
  ],
  steps: [
    {
      title: 'Many range questions',
      tag: 'Concept',
      body: [
        'Suppose we are asked again and again: what is the sum of `arr[l..r]`? For indices 1 to 4 that is 1 + 4 + 1 + 5 = 11.',
        'Adding the values each time costs O(n) per question. A **prefix sum** array lets us answer any of them in O(1).',
      ],
      picture: 'A car odometer: to know a trip’s distance, subtract the start reading from the end reading.',
      lines: [6],
      scene: [arr({ range: { from: 1, to: 4, label: 'sum = ?' } }), pre(0)],
      panel: [
        { label: 'n', sub: 'items', value: 6 },
        { label: 'query', sub: 'arr[1..4]', value: '?', hot: true },
      ],
    },
    {
      title: 'Start with an empty total',
      tag: 'Build',
      body: [
        '`P` has n + 1 = 7 slots. **P[i]** will hold the sum of the first i values, so P[0] is the sum of nothing: 0.',
        'Each slot of `P` lines up with the last value it includes, so P[0] hangs off the left end.',
      ],
      lines: [1, 2],
      scene: [arr(), pre(1, { hot: [0] })],
      panel: [
        { label: 'P[0]', sub: 'empty sum', value: 0, hot: true },
      ],
    },
    {
      title: 'Add one value at a time',
      tag: 'Build',
      body: [
        'Each new slot is the previous total plus one more value: P[1] = 0 + 3 = 3, P[2] = 3 + 1 = 4, P[3] = 4 + 4 = **8**.',
      ],
      lines: [3, 4],
      scene: [
        arr({ hot: [2], range: { from: 0, to: 2, label: 'in P[3]' } }),
        pre(4, { hot: [3] }),
      ],
      panel: [
        { label: 'i', sub: 'current index', value: 2 },
        { label: 'P[3]', sub: '4 + arr[2]', value: 8, hot: true },
      ],
    },
    {
      title: 'Prefix array complete',
      tag: 'Build',
      body: [
        'Continuing: P[4] = 9, P[5] = 14, P[6] = **16**. The last slot is the total of the whole array.',
        'Building it takes one pass: O(n).',
      ],
      lines: [3, 4],
      scene: [arr({ range: { from: 0, to: 5, label: 'all six' } }), pre(7, { hot: [6] })],
      panel: [
        { label: 'P[6]', sub: 'whole array', value: 16, hot: true },
        { label: 'work', sub: 'additions', value: 6 },
      ],
    },
    {
      title: 'Answer arr[1..4]',
      tag: 'Query',
      body: [
        '**P[5]** = 14 is the sum of indices 0–4. **P[1]** = 3 is the sum of index 0 alone.',
        'Subtract them and only indices 1–4 remain: 14 − 3 = **11**. Same answer as adding by hand.',
      ],
      lines: [6, 7],
      scene: [
        arr({ range: { from: 1, to: 4, label: 'sum 11' }, tones: { 0: 'dim' } }),
        pre(7, { hot: [1, 5], pointers: [{ i: 1, label: 'P[l]', tone: 'dark' }, { i: 5, label: 'P[r+1]', tone: 'accent' }] }),
      ],
      panel: [
        { label: 'P[5]', sub: 'indices 0–4', value: 14 },
        { label: 'P[1]', sub: 'index 0', value: 3 },
        { label: 'sum', sub: '14 − 3', value: 11, hot: true },
      ],
    },
    {
      title: 'Another query, same cost',
      tag: 'Query',
      body: [
        'Sum of `arr[2..3]`? That is P[4] − P[2] = 9 − 4 = **5**, which matches 4 + 1.',
        'Two reads and one subtraction, however wide the range is.',
      ],
      lines: [7],
      scene: [
        arr({ range: { from: 2, to: 3, label: 'sum 5' }, tones: { 0: 'dim', 1: 'dim' } }),
        pre(7, { hot: [2, 4], pointers: [{ i: 2, label: 'P[l]', tone: 'dark' }, { i: 4, label: 'P[r+1]', tone: 'accent' }] }),
      ],
      panel: [
        { label: 'P[4]', sub: 'indices 0–3', value: 9 },
        { label: 'P[2]', sub: 'indices 0–1', value: 4 },
        { label: 'sum', sub: '9 − 4', value: 5, hot: true },
      ],
    },
    {
      title: 'Pay once, ask forever',
      tag: 'Result',
      body: [
        'Building `P` costs **O(n)** time and O(n) extra space. After that every range sum is **O(1)**.',
        'The trade only pays off when the array does not change: one edit forces every later slot of `P` to be updated.',
      ],
      lines: [4, 7],
      scene: [arr(), pre(7, { tones: { 6: 'mint' } })],
      panel: [
        { label: 'build', sub: 'one pass', value: 'O(n)' },
        { label: 'query', sub: 'per range', value: 'O(1)', hot: true },
        { label: 'space', sub: 'P array', value: 'O(n)' },
      ],
    },
  ],
}
