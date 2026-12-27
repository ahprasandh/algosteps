// Merge intervals, drawn as a little timeline: one row per interval, one column per time unit 1..10.
// The front row ("out") shows the merged result growing.
const INPUT = [[8, 9], [1, 3], [9, 10], [4, 5], [2, 6]]
const SORTED = [...INPUT].sort((a, b) => a[0] - b[0]) // [1,3] [2,6] [4,5] [8,9] [9,10]
const T = 10
const name = ([a, b]) => `${a}-${b}`

// rows: intervals to draw, rowTone(i): tone of row i, out: merged list, outTones: tone per merged interval
function timeline({ rows, rowTone = () => 'stone', out = [], outTones = [], marks = [] }) {
  const bar = (iv, t) => Array.from({ length: T }, (_, k) => {
    const x = k + 1
    if (x < iv[0] || x > iv[1]) return { skip: true }
    return { v: x === iv[0] ? name(iv) : '', tone: t }
  })
  const outRow = Array.from({ length: T }, (_, k) => {
    const x = k + 1
    const j = out.findIndex(([a, b]) => x >= a && x <= b)
    if (j < 0) return { skip: true }
    return { v: x === out[j][0] ? name(out[j]) : '', tone: outTones[j] || 'blush', h: 16 }
  })
  return [{
    type: 'grid', id: 'g', cell: 30, gap: 3,
    rows: [...rows.map((iv, i) => bar(iv, rowTone(i))), Array.from({ length: T }, () => ({ skip: true })), outRow],
    colLabels: Array.from({ length: T }, (_, k) => k + 1),
    rowLabels: [...rows.map(() => ''), '', 'out'],
    marks,
  }]
}

// Scene for the merge loop after looking at sorted interval `cur`.
const merging = (cur, out, outTones, mark) => timeline({
  rows: SORTED,
  rowTone: (i) => (i < cur ? 'dim' : i === cur ? 'accent' : 'stone'),
  out, outTones, marks: mark ? [mark] : [],
})

export default {
  panelTitle: 'Merge state',
  code: [
    'mergeIntervals(list):',
    '    sort list by start',
    '    out ← [list[0]]',
    '    for each [s, e] in list after the first:',
    '        last ← out[end]',
    '        if s ≤ last.end:                 // overlap',
    '            last.end ← max(last.end, e)',
    '        else:',
    '            append [s, e] to out          // a gap',
    '    return out',
  ],
  steps: [
    {
      title: 'Overlapping time ranges',
      tag: 'Concept',
      body: [
        'We get five **intervals**, each a start and an end: 8-9, 1-3, 9-10, 4-5, 2-6. Each row on the board is one interval laid along a timeline from 1 to 10.',
        'Goal: combine every group that overlaps, so the result covers the same times with no overlaps.',
      ],
      picture: 'Folding a messy list of booked meeting slots into the blocks of time when the room is busy.',
      lines: [1],
      scene: timeline({ rows: INPUT }),
      panel: [
        { label: 'n', sub: 'intervals', value: 5 },
        { label: 'span', sub: 'timeline', value: '1–10' },
      ],
    },
    {
      title: 'Sort by start',
      tag: 'Sort',
      body: [
        'Sort the intervals by their **start**. Now anything that can overlap the latest merged block sits right after it, so one pass from top to bottom is enough.',
        'Order: 1-3, 2-6, 4-5, 8-9, 9-10.',
      ],
      lines: [2],
      scene: timeline({ rows: SORTED }),
      panel: [
        { label: 'first', sub: 'smallest start', value: '1-3' },
        { label: 'last', sub: 'largest start', value: '9-10' },
      ],
    },
    {
      title: 'Seed the output',
      tag: 'Step',
      body: [
        'The first interval, 1-3, starts the output list. It is the block we will try to grow.',
      ],
      lines: [3],
      scene: merging(0, [[1, 3]], ['accent'], { r: 6, c: 2, label: 'last', tone: 'accent' }),
      panel: [
        { label: 'last', sub: 'block being grown', value: '1-3', hot: true },
        { label: 'out', sub: 'blocks so far', value: 1 },
      ],
    },
    {
      title: '2-6 overlaps: stretch',
      tag: 'Overlap',
      body: [
        '2-6 starts at 2, which is not after the current end 3. They **overlap**, so instead of adding a new block we stretch the last one.',
        'The end becomes max(3, 6) = 6. The block is now 1-6.',
      ],
      lines: [5, 6, 7],
      scene: merging(1, [[1, 6]], ['accent'], { r: 6, c: 5, label: 'end 3 → 6', tone: 'accent' }),
      panel: [
        { label: 's ≤ end', sub: '2 ≤ 3', value: 'yes', hot: true },
        { label: 'last', sub: 'block being grown', value: '1-6' },
      ],
    },
    {
      title: '4-5 sits inside',
      tag: 'Overlap',
      body: [
        '4 ≤ 6, so 4-5 overlaps too. But it ends at 5, before 6.',
        'That is why the code takes the **max**: max(6, 5) = 6, and the block stays 1-6. Blindly copying 5 would shrink it.',
      ],
      lines: [6, 7],
      scene: merging(2, [[1, 6]], ['accent'], { r: 6, c: 5, label: 'max(6, 5) = 6', tone: 'accent' }),
      panel: [
        { label: 's ≤ end', sub: '4 ≤ 6', value: 'yes', hot: true },
        { label: 'last', sub: 'unchanged', value: '1-6' },
      ],
    },
    {
      title: '8-9 leaves a gap',
      tag: 'Gap',
      body: [
        '8 is greater than 6: time 7 is free, so there is a **gap**. The block 1-6 is finished.',
        'Append 8-9 as a new block. It becomes the one we try to grow next.',
      ],
      lines: [8, 9],
      scene: merging(3, [[1, 6], [8, 9]], ['dark', 'accent'], { r: 6, c: 7, label: 'new block', tone: 'accent' }),
      panel: [
        { label: 's ≤ end', sub: '8 ≤ 6', value: 'no', hot: true },
        { label: 'out', sub: 'blocks so far', value: 2 },
      ],
    },
    {
      title: 'Touching counts',
      tag: 'Overlap',
      body: [
        '9-10 starts at 9, exactly where 8-9 ends. Since 9 ≤ 9, we treat touching ranges as overlapping and merge.',
        'max(9, 10) = 10, so the block becomes 8-10.',
      ],
      lines: [6, 7],
      scene: merging(4, [[1, 6], [8, 10]], ['dark', 'accent'], { r: 6, c: 7, label: 'end 9 → 10', tone: 'accent' }),
      panel: [
        { label: 's ≤ end', sub: '9 ≤ 9', value: 'yes', hot: true },
        { label: 'last', sub: 'block being grown', value: '8-10' },
      ],
    },
    {
      title: 'Two blocks remain',
      tag: 'Result',
      body: [
        'Five intervals became two: **1-6** and **8-10**.',
        'Sorting costs O(n log n) and the single pass costs O(n), so the total is **O(n log n)** time, with O(n) space for the output.',
      ],
      lines: [10],
      scene: merging(5, [[1, 6], [8, 10]], ['mint', 'mint']),
      panel: [
        { label: 'out', sub: 'merged blocks', value: 2, hot: true },
        { label: 'time', sub: 'sort + one pass', value: 'O(n log n)' },
      ],
    },
  ],
}
