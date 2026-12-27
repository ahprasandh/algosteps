// Edit distance (Levenshtein) from LOVE (rows) to MOVIE (columns), then trace back the edits.
const S = 'LOVE', T = 'MOVIE'
const n = S.length, m = T.length
const D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
for (let i = 1; i <= n; i++)
  for (let j = 1; j <= m; j++)
    D[i][j] = S[i - 1] === T[j - 1] ? D[i - 1][j - 1] : 1 + Math.min(D[i - 1][j - 1], D[i - 1][j], D[i][j - 1])

// trace back: prefer a free match, then replace, delete, insert
const path = [[n, m]], edits = []
for (let i = n, j = m; i > 0 || j > 0;) {
  if (i > 0 && j > 0 && S[i - 1] === T[j - 1] && D[i][j] === D[i - 1][j - 1]) { i--; j-- }
  else if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + 1) { edits.unshift({ kind: 'replace', at: [i, j], text: `${S[i - 1]}→${T[j - 1]}` }); i--; j-- }
  else if (i > 0 && D[i][j] === D[i - 1][j] + 1) { edits.unshift({ kind: 'delete', at: [i, j], text: `del ${S[i - 1]}` }); i-- }
  else { edits.unshift({ kind: 'insert', at: [i, j], text: `ins ${T[j - 1]}` }); j-- }
  path.push([i, j])
}

// Letter headers drawn as flat blocks beside the grid (the grid's own labels are tiny).
const COS = Math.cos(Math.PI / 6), CELL = 36, GAP = 4
const toPlan = (wx, wy) => [(wx - wy) * COS, (wx + wy) / 2]
const heads = (hi, hj, tone = {}) => [
  ...[...T].map((ch, k) => ({ type: 'block', id: `hc${k}`, at: toPlan((k + 1) * (CELL + GAP) + CELL / 2, -CELL / 2 - 14), w: 28, h: 6, v: ch, tone: tone[`c${k + 1}`] || (k + 1 === hj ? 'accent' : 'dark') })),
  ...[...S].map((ch, k) => ({ type: 'block', id: `hr${k}`, at: toPlan(-CELL / 2 - 14, (k + 1) * (CELL + GAP) + CELL / 2), w: 28, h: 6, v: ch, tone: tone[`r${k + 1}`] || (k + 1 === hi ? 'accent' : 'dark') })),
]
const key = (i, j) => `${i},${j}`
const before = (ri, cj) => (i, j) => i === 0 || j === 0 || i < ri || (i === ri && j <= cj)
const table = (filled, extra = {}, headTones) => {
  const [hi, hj] = extra.hot?.[0] || [-1, -1]
  return [
    { type: 'grid', id: 'D', cell: CELL, gap: GAP, rows: D.map((row, i) => row.map((v, j) => (filled(i, j) ? v : { v: '', tone: 'ghost' }))), ...extra },
    ...heads(hi, hj, headTones),
  ]
}
const three = (i, j) => ({ [key(i - 1, j - 1)]: 'blush', [key(i - 1, j)]: 'blush', [key(i, j - 1)]: 'blush' })

export default {
  panelTitle: 'Edits',
  code: [
    'edit(S, T):',
    '    D[i][0] ← i, D[0][j] ← j          // delete all / insert all',
    '    for i from 1 to n:',
    '        for j from 1 to m:',
    '            if S[i] = T[j]:',
    '                D[i][j] ← D[i − 1][j − 1]     // free',
    '            else:',
    '                D[i][j] ← 1 + min(D[i − 1][j − 1],   // replace',
    '                                  D[i − 1][j],       // delete',
    '                                  D[i][j − 1])       // insert',
    '    return D[n][m]',
  ],
  steps: [
    {
      title: 'Turn one word into another',
      tag: 'Concept',
      body: [
        `How few single-letter edits turn **${S}** into **${T}**? An edit is: insert a letter, delete a letter, or replace one letter with another.`,
        'The answer is the **edit distance**. Spell checkers use it to suggest the closest real word.',
      ],
      picture: 'Fixing a typo with the fewest keystrokes.',
      lines: [1],
      scene: [...table(() => false)],
      panel: [
        { label: 'from', sub: 'rows', value: S, hot: true },
        { label: 'to', sub: 'columns', value: T, hot: true },
      ],
    },
    {
      title: 'Empty prefixes',
      tag: 'Base case',
      body: [
        '`D[i][j]` = edits to turn the first i letters of LOVE into the first j letters of MOVIE.',
        'Turning i letters into nothing takes i deletes (left column). Building j letters from nothing takes j inserts (top row).',
      ],
      lines: [2],
      scene: [...table((i, j) => i === 0 || j === 0, {
        tones: Object.fromEntries([...D[0].map((_, j) => key(0, j)), ...D.map((_, i) => key(i, 0))].map((k) => [k, 'blush'])),
      })],
      panel: [
        { label: 'D[4][0]', sub: '4 deletes', value: D[4][0] },
        { label: 'D[0][5]', sub: '5 inserts', value: D[0][5], hot: true },
      ],
    },
    {
      title: 'Three ways in',
      tag: 'Compare',
      body: [
        `L vs M differ. **Replace** L with M: diagonal ${D[0][0]} + 1. **Delete** L: up ${D[0][1]} + 1. **Insert** M: left ${D[1][0]} + 1.`,
        `The cheapest is replace: D = **${D[1][1]}**.`,
      ],
      lines: [7, 8, 9, 10],
      scene: [...table(before(1, 1), { hot: [[1, 1]], tones: three(1, 1) })],
      panel: [
        { label: 'replace', sub: 'diagonal + 1', value: D[0][0] + 1, hot: true },
        { label: 'delete', sub: 'up + 1', value: D[0][1] + 1 },
        { label: 'insert', sub: 'left + 1', value: D[1][0] + 1 },
      ],
    },
    {
      title: 'Matching letters are free',
      tag: 'Match',
      body: [
        `O meets O. Nothing to do, so copy the diagonal: D = ${D[1][1]} + 0 = **${D[2][2]}**.`,
        'Row L finished as ' + D[1].slice(1).join(', ') + '; each extra column costs one more insert.',
      ],
      lines: [5, 6],
      scene: [...table(before(2, 2), { hot: [[2, 2]], tones: { [key(1, 1)]: 'blush' } })],
      panel: [{ label: 'D[2][2]', sub: 'free match', value: D[2][2], hot: true }],
    },
    {
      title: 'Pick the cheapest move',
      tag: 'Compare',
      body: [
        `V meets V for free (${D[3][3]}). Next, V vs I differ: replace ${D[2][3]} + 1, delete ${D[2][4]} + 1, insert ${D[3][3]} + 1.`,
        `Inserting I is cheapest: D = **${D[3][4]}**.`,
      ],
      lines: [8, 9, 10],
      scene: [...table(before(3, 4), { hot: [[3, 4]], tones: three(3, 4) })],
      panel: [
        { label: 'replace', sub: 'diagonal + 1', value: D[2][3] + 1 },
        { label: 'delete', sub: 'up + 1', value: D[2][4] + 1 },
        { label: 'insert', sub: 'left + 1', value: D[3][3] + 1, hot: true },
      ],
    },
    {
      title: 'Fill to the corner',
      tag: 'Step',
      body: [
        `The last row finishes with E meeting E, a free match from the ${D[3][4]} diagonally above. The corner holds **${D[n][m]}**.`,
      ],
      lines: [3, 4, 11],
      scene: [...table(() => true, { hot: [[n, m]], tones: { [key(3, 4)]: 'blush' } })],
      panel: [{ label: 'D[4][5]', sub: 'edit distance', value: D[n][m], hot: true }],
    },
    {
      title: 'Trace back the edits',
      tag: 'Trace',
      body: [
        'Walk back from the corner, each time stepping to the neighbor that produced the value. Diagonal on equal letters is free; any other step is one edit.',
        `This path has exactly two edits: **${edits.map((e) => `${e.kind} ${e.kind === 'replace' ? e.text : e.text.slice(4)}`).join('** and **')}**.`,
      ],
      lines: [6, 8, 10],
      scene: [...table(() => true, {
        tones: Object.fromEntries([...path.map(([i, j]) => [key(i, j), 'blush']), ...edits.map((e) => [key(...e.at), 'accent'])]),
        marks: edits.map((e) => ({ r: e.at[0], c: e.at[1], label: e.text, tone: 'accent' })),
      })],
      panel: edits.map((e) => ({ label: e.kind, sub: `at row ${e.at[0]}, col ${e.at[1]}`, value: e.text, hot: true })),
    },
    {
      title: 'Two edits apart',
      tag: 'Result',
      body: [
        `LOVE → MOVE (replace L with M) → MOVIE (insert I). Edit distance **${D[n][m]}**.`,
        'The table has (n + 1)(m + 1) cells with O(1) work each: **O(n·m)** time and space. Two rows suffice if you only need the number.',
      ],
      lines: [11],
      scene: [...table(() => true, { tones: { [key(n, m)]: 'mint' } }, { c1: 'mint', c4: 'mint' })],
      panel: [
        { label: 'distance', sub: `${S} → ${T}`, value: D[n][m], hot: true },
        { label: 'time', sub: 'table cells', value: 'O(n·m)' },
      ],
    },
  ],
}
