// 4-Queens with backtracking. A queen is a tall block; squares it attacks in later rows are blush.
const N = 4
const attacks = (q, r, c) => q.some(([qr, qc]) => qc === c || Math.abs(qr - r) === Math.abs(qc - c))

// queens: [[row, col], ...] in placement order; cur: index of the queen to highlight
// dead: a row where every square is attacked; win: final solution colouring
function board(queens, { cur = queens.length - 1, dead = null, win = false } = {}) {
  const rows = Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) => {
      const qi = queens.findIndex(([qr, qc]) => qr === r && qc === c)
      if (qi >= 0) return { v: 'Q', h: 16, tone: win ? 'mint' : qi === cur ? 'accent' : 'dark' }
      if (r === dead) return { v: '×', tone: 'blush' }
      if (!win && attacks(queens, r, c) && r > Math.max(...queens.map(([qr]) => qr), -1)) return { v: '', tone: 'blush' }
      return { v: '' }
    }),
  )
  return {
    type: 'grid', id: 'b', cell: 40, gap: 4, rows,
    colLabels: [0, 1, 2, 3], rowLabels: ['r0', 'r1', 'r2', 'r3'],
    marks: dead === null ? [] : [{ r: dead, c: 0, label: 'dead end', tone: 'accent' }],
  }
}
const cols = (queens) => Array.from({ length: N }, (_, r) => queens.find(([qr]) => qr === r)?.[1] ?? '—').join(' ')

export default {
  panelTitle: 'Board',
  code: [
    'solve(row):',
    '    if row = n: return true             // all queens placed',
    '    for col from 0 to n − 1:',
    '        if safe(row, col):',
    '            place queen at (row, col)',
    '            if solve(row + 1): return true',
    '            remove queen at (row, col)   // backtrack',
    '    return false                        // dead end',
    'safe(r, c): no queen shares column c or a diagonal',
  ],
  steps: [
    {
      title: 'Four queens, no attacks',
      tag: 'Concept',
      body: [
        'Place 4 queens on a 4×4 board so that no two share a row, a column or a diagonal.',
        'Since each row can hold only one queen, we fill the board **one row at a time** and back up whenever a row has no safe square.',
      ],
      picture: 'Seating rivals at a dinner so that none of them can see each other.',
      lines: [1],
      scene: [board([])],
      panel: [
        { label: 'n', sub: 'board size', value: 4 },
        { label: 'columns', sub: 'queen per row', value: cols([]) },
      ],
    },
    {
      title: 'Row 0: column 0',
      tag: 'Place',
      body: [
        'The first safe square in row 0 is column 0. Place a queen there.',
        'The pink squares below are now **attacked**: its column and its diagonal.',
      ],
      lines: [3, 4, 5],
      scene: [board([[0, 0]])],
      panel: [{ label: 'columns', sub: 'queen per row', value: cols([[0, 0]]), hot: true }],
    },
    {
      title: 'Row 1: column 2',
      tag: 'Place',
      body: ['In row 1, column 0 is in the queen’s column and column 1 is on its diagonal. Column **2** is the first safe one.'],
      lines: [4, 5, 6],
      scene: [board([[0, 0], [1, 2]])],
      panel: [{ label: 'columns', sub: 'queen per row', value: cols([[0, 0], [1, 2]]), hot: true }],
    },
    {
      title: 'Row 2 is blocked',
      tag: 'Conflict',
      body: [
        'Every square in row 2 is attacked: columns 0 and 2 by the queens above, columns 1 and 3 by the diagonals of the row-1 queen.',
        'No safe square means `solve(2)` returns false: a **dead end**.',
      ],
      lines: [8],
      scene: [board([[0, 0], [1, 2]], { cur: -1, dead: 2 })],
      panel: [{ label: 'columns', sub: 'queen per row', value: cols([[0, 0], [1, 2]]) }, { label: 'row 2', sub: 'safe squares', value: 0, hot: true }],
    },
    {
      title: 'Backtrack: move row 1',
      tag: 'Backtrack',
      body: [
        '**Backtrack**: remove the row-1 queen and keep scanning that row. Column 3 is safe, so it moves there.',
        'Row 2 now has a safe square at column 1.',
      ],
      lines: [7, 3, 4, 5],
      scene: [board([[0, 0], [1, 3], [2, 1]])],
      panel: [{ label: 'columns', sub: 'queen per row', value: cols([[0, 0], [1, 3], [2, 1]]), hot: true }],
    },
    {
      title: 'Row 3 is blocked',
      tag: 'Conflict',
      body: [
        'Row 3 has no safe square either: columns 0, 1 and 3 are taken, and column 2 is on the diagonal of the row-2 queen.',
        'Row 2 and row 1 have no columns left to try, so the failure travels all the way back to row 0.',
      ],
      lines: [8, 7],
      scene: [board([[0, 0], [1, 3], [2, 1]], { cur: -1, dead: 3 })],
      panel: [{ label: 'columns', sub: 'queen per row', value: cols([[0, 0], [1, 3], [2, 1]]) }, { label: 'row 3', sub: 'safe squares', value: 0, hot: true }],
    },
    {
      title: 'Restart from column 1',
      tag: 'Backtrack',
      body: [
        'A queen in the corner leads nowhere, so row 0 moves to column **1**.',
        'Row 1 again finds its only safe square at column 3.',
      ],
      lines: [3, 4, 5, 6],
      scene: [board([[0, 1], [1, 3]], { cur: 0 })],
      panel: [{ label: 'columns', sub: 'queen per row', value: cols([[0, 1], [1, 3]]), hot: true }],
    },
    {
      title: 'A solution',
      tag: 'Result',
      body: [
        'Row 2 takes column 0, row 3 takes column 2, and `solve(4)` returns true. Queens sit at columns **1, 3, 0, 2**.',
        'Plain brute force would check every arrangement; pruning at the first conflict skips most of them. The worst case is still about **O(n!)**.',
      ],
      lines: [2],
      scene: [board([[0, 1], [1, 3], [2, 0], [3, 2]], { win: true })],
      panel: [
        { label: 'columns', sub: 'queen per row', value: cols([[0, 1], [1, 3], [2, 0], [3, 2]]), hot: true },
        { label: 'time', sub: 'worst case', value: 'O(n!)' },
      ],
    },
  ],
}
