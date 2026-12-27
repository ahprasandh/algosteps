// Grid paths: count routes from the top-left to the bottom-right of a 4 × 4 grid, moving only right or down.
const R = 4, C = 4
const P = Array.from({ length: R }, () => Array(C).fill(0))
for (let r = 0; r < R; r++)
  for (let c = 0; c < C; c++) P[r][c] = r === 0 || c === 0 ? 1 : P[r - 1][c] + P[r][c - 1]
const ANS = P[R - 1][C - 1]

// `filled(r, c)` says which cells show their number; `tones` keyed 'r,c'
const board = (filled, extra = {}) => ({
  type: 'grid', id: 'g', cell: 40,
  colLabels: ['c0', 'c1', 'c2', 'c3'], rowLabels: ['r0', 'r1', 'r2', 'r3'],
  rows: P.map((row, r) => row.map((v, c) => (filled(r, c) ? v : { v: '', tone: extra.tones?.[`${r},${c}`] || 'ghost' }))),
  ...extra,
})
const upTo = (rr, cc) => (r, c) => r < rr || (r === rr && c <= cc)
const edges = (r, c) => r === 0 || c === 0

export default {
  panelTitle: 'Paths',
  code: [
    'paths(R, C):',
    '    for r from 0 to R − 1:',
    '        for c from 0 to C − 1:',
    '            if r = 0 or c = 0:',
    '                P[r][c] ← 1             // one straight route',
    '            else:',
    '                P[r][c] ← P[r − 1][c] + P[r][c − 1]',
    '    return P[R − 1][C − 1]',
  ],
  steps: [
    {
      title: 'How many routes?',
      tag: 'Concept',
      body: [
        'A robot starts in the top-left corner of a 4 × 4 grid and must reach the bottom-right corner. Each move goes one cell **right** or one cell **down**.',
        'How many different routes are there? Listing them by hand gets messy fast.',
      ],
      picture: 'Walking across a city where every street is one-way, east or south.',
      lines: [1],
      scene: [board(() => false, {
        tones: { '0,0': 'accent', '3,3': 'blush' },
        marks: [{ r: 0, c: 0, label: 'start', tone: 'accent' }, { r: 3, c: 3, label: 'goal' }],
      })],
      panel: [
        { label: 'grid', sub: 'rows × cols', value: '4×4', hot: true },
        { label: 'moves', sub: 'allowed', value: 'R, D' },
      ],
    },
    {
      title: 'Where did you come from?',
      tag: 'Idea',
      body: [
        'Any route into a cell arrives either from the cell **above** or from the cell to the **left**. Those two groups never overlap.',
        'So the count for a cell is the count above plus the count to the left. Small answers build bigger ones.',
      ],
      lines: [7],
      scene: [board(() => false, {
        tones: { '2,2': 'accent', '1,2': 'blush', '2,1': 'blush' },
        marks: [{ r: 1, c: 2, label: 'above' }, { r: 2, c: 1, label: 'left' }],
      })],
      panel: [{ label: 'P[r][c]', sub: 'rule', value: 'up+left', hot: true }],
    },
    {
      title: 'Edges have one route',
      tag: 'Base case',
      body: [
        'Cells in the top row can only be reached by going right the whole way. Cells in the left column, only by going down.',
        'So every edge cell gets **1**.',
      ],
      lines: [4, 5],
      scene: [board(edges, { tones: { '0,1': 'blush', '0,2': 'blush', '0,3': 'blush', '1,0': 'blush', '2,0': 'blush', '3,0': 'blush' } })],
      panel: [{ label: 'edge cells', sub: 'each', value: 1, hot: true }],
    },
    {
      title: 'The first inside cell',
      tag: 'Step',
      body: [
        `Cell (1, 1) adds the 1 above it and the 1 to its left: **${P[1][1]}** routes (right-then-down, or down-then-right).`,
      ],
      lines: [7],
      scene: [board((r, c) => edges(r, c) || (r === 1 && c === 1), {
        hot: [[1, 1]], tones: { '0,1': 'blush', '1,0': 'blush' },
      })],
      panel: [{ label: 'P[1][1]', sub: '1 + 1', value: P[1][1], hot: true }],
    },
    {
      title: 'Fill row by row',
      tag: 'Step',
      body: [
        `Moving right along row 1: ${P[1][2]} = 1 + 2, then ${P[1][3]} = 1 + 3. Row 2 follows: (2, 2) = ${P[1][2]} + ${P[2][1]} = **${P[2][2]}**.`,
        'We go top to bottom, left to right, so the two cells we read are always done already.',
      ],
      lines: [2, 3, 7],
      scene: [board((r, c) => edges(r, c) || upTo(2, 2)(r, c), {
        hot: [[2, 2]], tones: { '1,2': 'blush', '2,1': 'blush' },
      })],
      panel: [
        { label: 'row 1', sub: 'values', value: P[1].join(' ') },
        { label: 'P[2][2]', sub: `${P[1][2]} + ${P[2][1]}`, value: P[2][2], hot: true },
      ],
    },
    {
      title: 'Finish row 2',
      tag: 'Step',
      body: [`(2, 3) = ${P[1][3]} + ${P[2][2]} = **${P[2][3]}**. Row 2 now reads ${P[2].join(', ')}.`],
      lines: [7],
      scene: [board((r, c) => edges(r, c) || upTo(2, 3)(r, c), {
        hot: [[2, 3]], tones: { '1,3': 'blush', '2,2': 'blush' },
      })],
      panel: [{ label: 'P[2][3]', sub: `${P[1][3]} + ${P[2][2]}`, value: P[2][3], hot: true }],
    },
    {
      title: 'Reach the goal',
      tag: 'Result',
      body: [
        `Row 3 fills as ${P[3].join(', ')}. The goal holds ${P[2][3]} + ${P[3][2]} = **${ANS}** routes.`,
        'Check: every route is 3 rights and 3 downs in some order, and there are 20 ways to choose which 3 of the 6 moves are rights.',
      ],
      lines: [7, 8],
      scene: [board(() => true, {
        tones: { '3,3': 'mint', '2,3': 'blush', '3,2': 'blush' },
      })],
      panel: [{ label: 'routes', sub: 'to the goal', value: ANS, hot: true }],
    },
    {
      title: 'Cost and a space saver',
      tag: 'Cost',
      body: [
        'Each of the R × C cells is one addition, so the table takes **O(R·C)** time and space.',
        'Each row only reads the row above it, so keeping a single row of length C is enough: O(C) space.',
      ],
      lines: [2, 3],
      scene: [board(() => true, {
        tones: { '0,0': 'dim', '0,1': 'dim', '0,2': 'dim', '0,3': 'dim', '1,0': 'dim', '1,1': 'dim', '1,2': 'dim', '1,3': 'dim', '2,0': 'blush', '2,1': 'blush', '2,2': 'blush', '2,3': 'blush', '3,3': 'mint' },
      })],
      panel: [
        { label: 'time', sub: 'one add per cell', value: 'O(R·C)' },
        { label: 'space', sub: 'one row', value: 'O(C)', hot: true },
      ],
    },
  ],
}
