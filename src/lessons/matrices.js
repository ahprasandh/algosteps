// 2D arrays: a 3 × 4 matrix, its row-major layout in memory, row/column walks and a spiral walk.
const COS = Math.cos(Math.PI / 6)
// Convert a world offset (x along a row, y toward the viewer) into plan units for `at`.
const W = (wx, wy) => [((wx - wy) / 2) * 2 * COS, (wx + wy) / 2]

const R = 3, C = 4
const M = Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => r * C + c + 1))
const FLAT = M.flat()
const SPIRAL = [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [2, 2], [2, 1], [2, 0], [1, 0], [1, 1], [1, 2]]
const STRIP = W(-30, 215) // where the 12-cell strip below the matrix sits

const grid = (extra = {}) => ({
  type: 'grid', id: 'm', title: 'M', cell: 40, gap: 5, rows: M,
  rowLabels: [0, 1, 2], colLabels: [0, 1, 2, 3], ...extra,
})
const cellTones = (list, t, base = {}) => { list.forEach(([r, c]) => { base[`${r},${c}`] = t }); return base }
const mem = (extra = {}) => ({ type: 'array', id: 'mem', title: 'memory', at: STRIP, cells: FLAT, ...extra })

// Spiral after `k` cells have been visited; the last `fresh` of them are highlighted as the current leg.
function spiral(k, fresh, done = false) {
  const seen = SPIRAL.slice(0, k)
  const tones = cellTones(seen.slice(0, k - fresh), done ? 'mint' : 'dark')
  cellTones(seen.slice(k - fresh), done ? 'mint' : 'accent', tones)
  const out = SPIRAL.map(([r, c], i) => (i < k ? { v: M[r][c], tone: done ? 'mint' : i >= k - fresh ? 'accent' : 'dark' } : { v: '', tone: 'ghost' }))
  return [grid({ tones }), { type: 'array', id: 'sp', title: 'order', at: STRIP, cells: out }]
}

export default {
  panelTitle: 'Matrix',
  code: [
    'x ← M[r][c]                       // row r, column c',
    'address(r, c) ← r × cols + c       // row-major',
    'for r from 0 to rows − 1:          // row by row',
    '    for c from 0 to cols − 1: visit M[r][c]',
    'spiral(M):',
    '    top ← 0, bottom ← rows − 1, left ← 0, right ← cols − 1',
    '    while top ≤ bottom and left ≤ right:',
    '        walk top row →;  top ← top + 1',
    '        walk right column ↓;  right ← right − 1',
    '        if top ≤ bottom: walk bottom row ←;  bottom ← bottom − 1',
    '        if left ≤ right: walk left column ↑;  left ← left + 1',
  ],
  steps: [
    {
      title: 'A table of values',
      tag: 'Concept',
      body: [
        'A **2D array** (a matrix) arranges values in rows and columns. Ours, M, has 3 rows and 4 columns holding 1 to 12.',
        'Rows are numbered 0 to 2 and columns 0 to 3, both counting from 0.',
      ],
      picture: 'Theatre seats: you need a row letter and a seat number to find your chair.',
      lines: [1],
      scene: [grid()],
      panel: [
        { label: 'rows', sub: 'height', value: 3 },
        { label: 'cols', sub: 'width', value: 4 },
        { label: 'cells', sub: 'rows × cols', value: 12 },
      ],
    },
    {
      title: 'Two indices pick a cell',
      tag: 'Access',
      body: [
        '`M[1][2]` means row 1, then column 2. Where that row and that column cross, we find **7**.',
        'Always row first, then column. Mixing them up is the most common matrix bug.',
      ],
      lines: [1],
      scene: [grid({
        tones: { ...cellTones([[1, 0], [1, 1], [1, 3], [0, 2], [2, 2]], 'blush') },
        hot: [[1, 2]],
      })],
      panel: [{ label: 'x', sub: 'M[1][2]', value: 7, hot: true }],
    },
    {
      title: 'Memory is one long row',
      tag: 'Layout',
      body: [
        'Memory has no rows and columns, only addresses. Most languages store a matrix **row-major**: row 0, then row 1, then row 2, end to end.',
        'So `M[r][c]` lives at index r × 4 + c. For M[1][2] that is 1 × 4 + 2 = **6**, and index 6 does hold 7.',
      ],
      lines: [2],
      scene: [grid({ hot: [[1, 2]] }), mem({ tones: { 4: 'blush', 5: 'blush', 7: 'blush' }, hot: [6], pointers: [{ i: 6, label: '1 × 4 + 2', tone: 'accent' }] })],
      panel: [
        { label: 'r × cols + c', sub: '1 × 4 + 2', value: 6, hot: true },
        { label: 'value', sub: 'memory[6]', value: 7 },
      ],
    },
    {
      title: 'Walking a row',
      tag: 'Traverse',
      body: [
        'The usual double loop visits row 0, then row 1, then row 2. Inside a row, c moves from 0 to 3.',
        'Row 1 is cells 5, 6, 7, 8, sitting at memory indices **4 to 7**, side by side. Reading neighbours in memory is what caches are best at.',
      ],
      lines: [3, 4],
      scene: [grid({ tones: cellTones([[0, 0], [0, 1], [0, 2], [0, 3]], 'dark'), hot: [[1, 0], [1, 1], [1, 2], [1, 3]] }), mem({ tones: { 0: 'dark', 1: 'dark', 2: 'dark', 3: 'dark' }, range: { from: 4, to: 7, label: 'row 1' }, hot: [4, 5, 6, 7] })],
      panel: [
        { label: 'r', sub: 'current row', value: 1, hot: true },
        { label: 'indices', sub: 'in memory', value: '4–7' },
      ],
    },
    {
      title: 'Walking a column',
      tag: 'Traverse',
      body: [
        'Swap the two loops and you go down column 2: values 3, 7, 11.',
        'In memory those sit at indices 2, 6, 10, each **4 apart** (one full row). Same answer, but the reads jump around.',
      ],
      lines: [3, 4],
      scene: [grid({ hot: [[0, 2], [1, 2], [2, 2]] }), mem({ hot: [2, 6, 10], pointers: [{ i: 2, label: 'r0' }, { i: 6, label: 'r1' }, { i: 10, label: 'r2' }] })],
      panel: [
        { label: 'c', sub: 'current column', value: 2, hot: true },
        { label: 'stride', sub: 'gap in memory', value: 4 },
      ],
    },
    {
      title: 'Spiral: across, then down',
      tag: 'Spiral',
      body: [
        'A **spiral walk** circles the matrix from the outside in. Keep four borders: top, bottom, left, right.',
        'Walk the top row (1, 2, 3, 4), then down the right column (8, 12). Each time a side is done, pull that border in.',
      ],
      lines: [5, 6, 7, 8, 9],
      scene: spiral(6, 6),
      panel: [
        { label: 'top', sub: 'was 0', value: 1, hot: true },
        { label: 'right', sub: 'was 3', value: 2, hot: true },
        { label: 'visited', sub: 'of 12', value: 6 },
      ],
    },
    {
      title: 'Along the bottom, up the left',
      tag: 'Spiral',
      body: [
        'Now go right to left along the bottom row (11, 10, 9), then up the left column. Only one cell is left there: 5.',
        'Bottom moves up to 1 and left moves in to 1. The outer ring is done.',
      ],
      lines: [10, 11],
      scene: spiral(10, 4),
      panel: [
        { label: 'bottom', sub: 'was 2', value: 1, hot: true },
        { label: 'left', sub: 'was 0', value: 1, hot: true },
        { label: 'visited', sub: 'of 12', value: 10 },
      ],
    },
    {
      title: 'The inner strip',
      tag: 'Result',
      body: [
        'The borders now box in just row 1, columns 1 to 2. Walk it: 6, 7. The borders cross, so we stop.',
        'Order: 1 2 3 4 8 12 11 10 9 5 6 7. Every walk here touches each cell once: **O(rows × cols)** time.',
      ],
      lines: [7, 8],
      scene: spiral(12, 12, true),
      panel: [
        { label: 'visited', sub: 'all cells', value: 12, hot: true },
        { label: 'time', sub: 'any full walk', value: 'O(r·c)' },
      ],
    },
  ],
}
