// Longest common subsequence of DATA (rows) and ADAPT (columns), then trace back the letters.
const X = 'DATA', Y = 'ADAPT'
const n = X.length, m = Y.length
const L = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0))
for (let i = 1; i <= n; i++)
  for (let j = 1; j <= m; j++)
    L[i][j] = X[i - 1] === Y[j - 1] ? L[i - 1][j - 1] + 1 : Math.max(L[i - 1][j], L[i][j - 1])

// trace back from the bottom-right corner
const path = [], matches = []
for (let i = n, j = m; i > 0 && j > 0;) {
  path.push([i, j])
  if (X[i - 1] === Y[j - 1]) { matches.unshift([i, j]); i--; j-- }
  else if (L[i - 1][j] >= L[i][j - 1]) i--
  else j--
}
const LCS = matches.map(([i]) => X[i - 1]).join('')

const before = (ri, cj) => (i, j) => i === 0 || j === 0 || i < ri || (i === ri && j <= cj)
// Letter headers drawn as flat blocks beside the grid (the grid's own labels are too small for this).
const COS = Math.cos(Math.PI / 6), CELL = 36, GAP = 4
const toPlan = (wx, wy) => [(wx - wy) * COS, (wx + wy) / 2]
const heads = (hi = -1, hj = -1, mi = [], mj = []) => [
  ...[...Y].map((ch, k) => ({ type: 'block', id: `hc${k}`, at: toPlan((k + 1) * (CELL + GAP) + CELL / 2, -CELL / 2 - 14), w: 28, h: 6, v: ch, tone: k + 1 === hj ? 'accent' : mj.includes(k + 1) ? 'mint' : 'dark' })),
  ...[...X].map((ch, k) => ({ type: 'block', id: `hr${k}`, at: toPlan(-CELL / 2 - 14, (k + 1) * (CELL + GAP) + CELL / 2), w: 28, h: 6, v: ch, tone: k + 1 === hi ? 'accent' : mi.includes(k + 1) ? 'mint' : 'dark' })),
]
const grid = (filled, extra = {}) => ({
  type: 'grid', id: 'L', cell: CELL, gap: GAP,
  rows: L.map((row, i) => row.map((v, j) => (filled(i, j) ? v : { v: '', tone: 'ghost' }))),
  ...extra,
})
const table = (filled, extra = {}) => {
  const h = extra.hot?.[0] || [-1, -1]
  return [grid(filled, extra), ...heads(h[0], h[1], extra.mi, extra.mj)]
}
const key = (i, j) => `${i},${j}`

export default {
  panelTitle: 'LCS',
  code: [
    'lcs(X, Y):',
    '    L[i][0] ← 0, L[0][j] ← 0          // empty prefix',
    '    for i from 1 to n:',
    '        for j from 1 to m:',
    '            if X[i] = Y[j]:',
    '                L[i][j] ← L[i − 1][j − 1] + 1    // match: diagonal',
    '            else:',
    '                L[i][j] ← max(L[i − 1][j], L[i][j − 1])',
    '    return L[n][m]',
  ],
  steps: [
    {
      title: 'Letters in common',
      tag: 'Concept',
      body: [
        `Find the longest string of letters that appears **in order** in both ${X} and ${Y}. Letters may be skipped, but never reordered.`,
        'This is the **longest common subsequence** (LCS). Tools like diff use it to line up two versions of a file.',
      ],
      picture: 'Two people retelling the same story; the LCS is the part both told in the same order.',
      lines: [1],
      scene: [...table(() => false)],
      panel: [
        { label: 'X', sub: 'rows', value: X, hot: true },
        { label: 'Y', sub: 'columns', value: Y, hot: true },
      ],
    },
    {
      title: 'Compare prefixes',
      tag: 'Base case',
      body: [
        '`L[i][j]` = the LCS length of the first i letters of DATA and the first j letters of ADAPT.',
        'If either prefix is empty (the · row and column), there is nothing in common: **0**.',
      ],
      lines: [2],
      scene: [...table((i, j) => i === 0 || j === 0, { tones: Object.fromEntries([...Array(m + 1).keys()].map((j) => [key(0, j), 'blush']).concat([...Array(n + 1).keys()].map((i) => [key(i, 0), 'blush']))) })],
      panel: [{ label: 'table', sub: 'rows × cols', value: `${n + 1}×${m + 1}`, hot: true }],
    },
    {
      title: 'A match',
      tag: 'Match',
      body: [
        'Row D, column D: the last letters match. Use that D, and add 1 to the answer for both prefixes without it, the cell **diagonally** up-left.',
        `L = ${L[0][1]} + 1 = **${L[1][2]}**.`,
      ],
      lines: [5, 6],
      scene: [...table(before(1, 2), { hot: [[1, 2]], tones: { [key(0, 1)]: 'blush' } })],
      panel: [{ label: 'L[D][D]', sub: 'diagonal + 1', value: L[1][2], hot: true }],
    },
    {
      title: 'Matches stack up',
      tag: 'Match',
      body: [
        `Row A (2nd letter of DATA), column A (3rd of ADAPT) match too. The diagonal cell already holds ${L[1][2]} from the D match.`,
        `So L = ${L[1][2]} + 1 = **${L[2][3]}**: the common part "DA".`,
      ],
      lines: [5, 6],
      scene: [...table(before(2, 3), { hot: [[2, 3]], tones: { [key(1, 2)]: 'blush' } })],
      panel: [{ label: 'L[2][3]', sub: 'diagonal + 1', value: L[2][3], hot: true }],
    },
    {
      title: 'No match: take the best',
      tag: 'Compare',
      body: [
        `A and P differ, so one of them must be dropped. Drop A: look **up** (${L[1][4]}). Drop P: look **left** (${L[2][3]}).`,
        `Keep the larger: L = **${L[2][4]}**.`,
      ],
      lines: [7, 8],
      scene: [...table(before(2, 4), { hot: [[2, 4]], tones: { [key(1, 4)]: 'blush', [key(2, 3)]: 'blush' } })],
      panel: [
        { label: 'up', sub: 'drop A', value: L[1][4] },
        { label: 'left', sub: 'drop P', value: L[2][4 - 1] },
        { label: 'L[2][4]', sub: 'max', value: L[2][4], hot: true },
      ],
    },
    {
      title: 'Fill the whole table',
      tag: 'Step',
      body: [
        `The same two rules fill every remaining cell. T meets T for a 3, and the bottom-right corner ends as **${L[n][m]}**.`,
      ],
      lines: [3, 4, 9],
      scene: [...table(() => true, { hot: [[n, m]], tones: { [key(3, 5)]: 'blush' } })],
      panel: [{ label: 'L[n][m]', sub: 'LCS length', value: L[n][m], hot: true }],
    },
    {
      title: 'Trace back the letters',
      tag: 'Trace',
      body: [
        'Walk back from the corner. On a match, that letter is in the answer: step diagonally. Otherwise step toward the larger neighbor (up or left).',
        `The matches we pass, read in order, spell **${LCS}**.`,
      ],
      lines: [5, 6, 8],
      scene: [...table(() => true, {
        tones: Object.fromEntries([...path.map(([i, j]) => [key(i, j), 'blush']), ...matches.map(([i, j]) => [key(i, j), 'mint'])]),
        mi: matches.map(([i]) => i), mj: matches.map(([, j]) => j),
      })],
      panel: [{ label: 'LCS', sub: 'common letters', value: LCS, hot: true }],
    },
    {
      title: 'The answer and its cost',
      tag: 'Result',
      body: [
        `${LCS} is a longest common subsequence of ${X} and ${Y}, length ${LCS.length}.`,
        'There are (n + 1)(m + 1) cells, each filled by O(1) work: **O(n·m)** time and space. The trace back adds only O(n + m) steps.',
      ],
      lines: [9],
      scene: [...table(() => true, { tones: Object.fromEntries(matches.map(([i, j]) => [key(i, j), 'mint'])) })],
      panel: [
        { label: 'length', sub: LCS, value: LCS.length, hot: true },
        { label: 'time', sub: 'table cells', value: 'O(n·m)' },
      ],
    },
  ],
}
