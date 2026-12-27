// 0/1 knapsack: three items, bag capacity 5. Table rows = items considered, columns = capacity.
const items = [
  { name: 'A', w: 2, v: 3 },
  { name: 'B', w: 3, v: 4 },
  { name: 'C', w: 4, v: 5 },
]
const W = 5, n = items.length
const dp = Array.from({ length: n + 1 }, () => Array(W + 1).fill(0))
for (let i = 1; i <= n; i++)
  for (let c = 0; c <= W; c++) {
    const { w, v } = items[i - 1]
    dp[i][c] = dp[i - 1][c]
    if (w <= c) dp[i][c] = Math.max(dp[i][c], v + dp[i - 1][c - w])
  }
// trace back which items were taken
const path = []
const taken = []
for (let i = n, c = W; i > 0; i--) {
  path.push([i, c])
  if (dp[i][c] !== dp[i - 1][c]) { taken.push(items[i - 1].name); c -= items[i - 1].w }
}
const BEST = dp[n][W]

const before = (rr, cc) => (r, c) => r < rr || (r === rr && c <= cc)
// Row / column headers drawn as flat blocks beside the grid (the grid's own labels are tiny).
const COS = Math.cos(Math.PI / 6), CELL = 36, GAP = 4
const toPlan = (wx, wy) => [(wx - wy) * COS, (wx + wy) / 2]
const heads = (hi, hj) => [
  ...Array.from({ length: W + 1 }, (_, c) => ({ type: 'block', id: `hc${c}`, at: toPlan(c * (CELL + GAP) + CELL / 2, -CELL / 2 - 14), w: 28, h: 6, v: c, tone: c === hj ? 'accent' : 'dark' })),
  ...items.map((it, k) => ({ type: 'block', id: `hr${k}`, at: toPlan(-CELL / 2 - 14, (k + 1) * (CELL + GAP) + CELL / 2), w: 28, h: 6, v: it.name, tone: k + 1 === hi ? 'accent' : 'dark' })),
]
const table = (filled, extra = {}) => {
  const [hi, hj] = extra.hot?.[0] || [-1, -1]
  return [
    {
      type: 'grid', id: 'k', cell: CELL, gap: GAP,
      rows: dp.map((row, r) => row.map((v, c) => (filled(r, c) ? v : { v: '', tone: 'ghost' }))),
      ...extra,
    },
    ...heads(hi, hj),
  ]
}
const shelf = (tones = {}) => ({
  type: 'array', id: 'it', title: 'value', at: [-360, 60],
  cells: items.map((it) => it.v), labels: items.map((it) => `${it.name} w${it.w}`), tones,
})

export default {
  panelTitle: 'Knapsack',
  code: [
    'knapsack(items, W):',
    '    dp[0][c] ← 0 for every c        // no items, no value',
    '    for i from 1 to n:',
    '        for c from 0 to W:',
    '            dp[i][c] ← dp[i − 1][c]           // skip item i',
    '            if w[i] ≤ c:                     // or take it',
    '                dp[i][c] ← max(dp[i][c], v[i] + dp[i − 1][c − w[i]])',
    '    return dp[n][W]',
  ],
  steps: [
    {
      title: 'Pack the most value',
      tag: 'Concept',
      body: [
        `A bag holds weight ${W}. Item A weighs 2 and is worth 3, B weighs 3 worth 4, C weighs 4 worth 5. Each item goes in **whole or not at all**.`,
        'Grabbing the most valuable item first (C) is not best. We need to weigh every combination, smartly.',
      ],
      picture: 'Packing a carry-on with a weight limit and deciding which souvenirs make the cut.',
      lines: [1],
      scene: [shelf(), ...table(() => false)],
      panel: [
        { label: 'W', sub: 'bag capacity', value: W, hot: true },
        { label: 'items', sub: 'to choose from', value: n },
      ],
    },
    {
      title: 'Set up the table',
      tag: 'Idea',
      body: [
        '`dp[i][c]` = the best value using only the first i items with a bag of capacity c. Rows are items, columns are capacities 0 to 5.',
        'The top row uses no items at all, so it is all **0**.',
      ],
      lines: [2],
      scene: [shelf(), ...table((r) => r === 0, { tones: Object.fromEntries(dp[0].map((_, c) => [`0,${c}`, 'blush'])) })],
      panel: [{ label: 'table', sub: 'rows × cols', value: `${n + 1}×${W + 1}`, hot: true }],
    },
    {
      title: 'Row A: one item',
      tag: 'Step',
      body: [
        'With only A available, a bag of capacity 0 or 1 is too small (value 0). From capacity 2 upward, A fits and gives **3**.',
      ],
      lines: [5, 6, 7],
      scene: [shelf({ 0: 'accent' }), ...table(before(1, W), { hot: [[1, 2]], tones: { '1,3': 'blush', '1,4': 'blush', '1,5': 'blush' } })],
      panel: [{ label: 'dp[A][2]', sub: 'A fits', value: dp[1][2], hot: true }],
    },
    {
      title: 'Skip or take?',
      tag: 'Compare',
      body: [
        `Row B, capacity 3. **Skip** B: copy the cell above, ${dp[1][3]}. **Take** B: 4 plus the best for the leftover capacity 0 in the row above, 4 + ${dp[1][0]} = 4.`,
        `The bigger choice wins: dp = **${dp[2][3]}**.`,
      ],
      lines: [5, 6, 7],
      scene: [shelf({ 1: 'accent' }), ...table(before(2, 3), { hot: [[2, 3]], tones: { '1,3': 'blush', '1,0': 'blush' } })],
      panel: [
        { label: 'skip', sub: 'cell above', value: dp[1][3] },
        { label: 'take', sub: '4 + dp[A][0]', value: 4 + dp[1][0] },
        { label: 'dp[B][3]', sub: 'max', value: dp[2][3], hot: true },
      ],
    },
    {
      title: 'Combining items',
      tag: 'Compare',
      body: [
        `Row B, capacity 5. Skip gives ${dp[1][5]}. Take B and 2 units of room are left; the row above says that room is worth ${dp[1][2]}. So 4 + 3 = **${dp[2][5]}**.`,
        'The diagonal jump back by B’s weight is how the table mixes items together.',
      ],
      lines: [6, 7],
      scene: [shelf({ 1: 'accent' }), ...table(before(2, 5), { hot: [[2, 5]], tones: { '1,5': 'blush', '1,2': 'blush' } })],
      panel: [
        { label: 'skip', sub: 'cell above', value: dp[1][5] },
        { label: 'take', sub: '4 + dp[A][2]', value: 4 + dp[1][2] },
        { label: 'dp[B][5]', sub: 'max', value: dp[2][5], hot: true },
      ],
    },
    {
      title: 'Row C changes little',
      tag: 'Step',
      body: [
        `C helps at capacity 4 (5 beats ${dp[2][4]}). At capacity 5, taking C leaves room 1, worth ${dp[2][1]}, for a total of 5. Skipping keeps **${dp[3][5]}**.`,
      ],
      lines: [5, 6, 7],
      scene: [shelf({ 2: 'accent' }), ...table(() => true, { hot: [[3, 5]], tones: { '3,4': 'blush', '2,5': 'blush', '2,1': 'blush' } })],
      panel: [
        { label: 'dp[C][4]', sub: '5 vs 4', value: dp[3][4] },
        { label: 'dp[C][5]', sub: '5 vs 7', value: dp[3][5], hot: true },
      ],
    },
    {
      title: 'Trace back the choice',
      tag: 'Trace',
      body: [
        'Start at the bottom-right. If a cell equals the one above, that item was skipped: C was skipped.',
        'If it differs, the item was taken: B is in, so jump left by 3. A differs from above too, so A is in.',
      ],
      lines: [5, 7],
      scene: [
        shelf({ 0: 'mint', 1: 'mint', 2: 'dim' }),
        ...table(() => true, {
          tones: { '3,5': 'blush', '2,5': 'mint', '1,2': 'mint' },
          marks: [{ r: 2, c: 5, label: 'take B', tone: 'accent' }, { r: 1, c: 2, label: 'take A', tone: 'accent' }],
        }),
      ],
      panel: [
        { label: 'taken', sub: 'items', value: taken.slice().reverse().join(' + '), hot: true },
        { label: 'weight', sub: 'used', value: 5 },
      ],
    },
    {
      title: 'Best value: 7',
      tag: 'Result',
      body: [
        `A + B fill the bag exactly and are worth **${BEST}**, beating C alone (5).`,
        'The table has (n + 1) × (W + 1) cells, each filled in O(1), so the cost is **O(n·W)** time and space. One row at a time is enough if you only need the value.',
      ],
      lines: [8],
      scene: [shelf({ 0: 'mint', 1: 'mint', 2: 'dim' }), ...table(() => true, { tones: { '3,5': 'mint' } })],
      panel: [
        { label: 'best', sub: 'dp[C][5]', value: BEST, hot: true },
        { label: 'cost', sub: 'time', value: 'O(n·W)' },
      ],
    },
  ],
}
