// Maximum subarray (Kadane): track the best sum of a run that ends at i, and the best seen anywhere.
const COS = Math.cos(Math.PI / 6)
// plan position for a layer shifted by (dx, dy) world units from the first layer
const shift = (dx, dy) => [(dx - dy) * COS, (dx + dy) / 2]
const CUR_AT = shift(0, -125) // the "cur" row sits right behind arr, cell for cell

const vals = [2, -3, 4, -1, 2, -5, 3]
const g = { v: '', tone: 'ghost' }

// run Kadane once and record a frame per index
const frames = []
{
  let cur = 0, best = -Infinity, start = 0, bestI = 0
  vals.forEach((x, i) => {
    if (i === 0 || x > cur + x) { cur = x; start = i } else cur = cur + x
    if (cur > best) { best = cur; bestI = i }
    frames.push({ i, cur, best, start, bestI })
  })
}
const curRow = (upto, extra = {}) => ({
  type: 'array', id: 'c', title: 'cur', at: CUR_AT,
  cells: vals.map((_, k) => (k <= upto ? frames[k].cur : { ...g })),
  ...extra,
})
const arr = (extra = {}) => ({ type: 'array', id: 'a', title: 'arr', cells: vals, ...extra })

// standard frame for index i
const at = (i, extra = {}) => {
  const f = frames[i]
  return [
    arr({ hot: [i], range: { from: f.start, to: i, label: `run ${f.cur}` }, ...extra.arr }),
    curRow(i, {
      hot: [i],
      tones: { [f.bestI]: f.bestI === i ? undefined : 'mint' },
      pointers: f.bestI === i
        ? [{ i, label: `i · best ${f.best}`, tone: 'accent' }]
        : [{ i, label: 'i', tone: 'accent' }, { i: f.bestI, label: `best ${f.best}`, tone: 'dark' }],
      ...extra.cur,
    }),
  ]
}
const rows = (i, sub) => [
  { label: 'cur', sub, value: frames[i].cur, hot: true },
  { label: 'best', sub: 'anywhere so far', value: frames[i].best },
]

export default {
  panelTitle: "Kadane's scan",
  code: [
    'maxSubarray(arr):',
    '    cur ← arr[0], best ← arr[0]',
    '    for i from 1 to n − 1:',
    '        // extend the run, or start fresh at i',
    '        cur ← max(arr[i], cur + arr[i])',
    '        best ← max(best, cur)',
    '    return best',
  ],
  steps: [
    {
      title: 'Largest sum of a run',
      tag: 'Concept',
      body: [
        'Find the contiguous run of values with the **largest sum**. Negative numbers make this tricky: sometimes it pays to pass through a small loss to reach a bigger gain.',
        'Checking every run is O(n²). **Kadane’s algorithm** does it in one pass, filling the `cur` row behind the array as it goes.',
      ],
      picture: 'A traveller carrying a backpack of savings: if the pack ever goes into debt, drop it and start fresh.',
      lines: [1],
      scene: [arr(), curRow(-1)],
      panel: [
        { label: 'n', sub: 'items', value: 7 },
        { label: 'best', sub: 'not known yet', value: '?' },
      ],
    },
    {
      title: 'Start with the first value',
      tag: 'Setup',
      body: [
        '`cur` is the best sum of a run that **ends exactly at i**. At index 0 the only run is [2], so cur = 2 and best = 2.',
      ],
      lines: [2],
      scene: at(0),
      panel: rows(0, 'ends at 0'),
    },
    {
      title: 'Extend through a loss',
      tag: 'Step',
      body: [
        'At index 1 we pick the larger of starting fresh (−3) or extending (2 + −3 = −1). Extending wins: **cur = −1**.',
        'best stays 2, still sitting at index 0.',
      ],
      lines: [5, 6],
      scene: at(1),
      panel: rows(1, 'max(−3, −1)'),
    },
    {
      title: 'Negative run: start fresh',
      tag: 'Restart',
      body: [
        'At index 2, extending gives −1 + 4 = 3, but starting fresh gives 4. A negative `cur` only drags the next value down, so we **drop the old run** and begin at index 2.',
        'cur = 4, which beats best: best = 4.',
      ],
      lines: [4, 5, 6],
      scene: at(2),
      panel: rows(2, 'max(4, 3)'),
    },
    {
      title: 'A small dip is worth keeping',
      tag: 'Step',
      body: [
        'At index 3, extending gives 4 + −1 = 3, better than −1 alone. **cur = 3**.',
        'It is below best (4), but the run stays alive because it is still positive.',
      ],
      lines: [5, 6],
      scene: at(3),
      panel: rows(3, 'max(−1, 3)'),
    },
    {
      title: 'New best: 5',
      tag: 'Step',
      body: [
        'At index 4, extending gives 3 + 2 = **5**, better than 2 alone. That beats 4, so best = 5.',
        'Keeping the −1 paid off: the run 4, −1, 2 is worth more than 4 by itself.',
      ],
      lines: [5, 6],
      scene: at(4),
      panel: rows(4, 'max(2, 5)'),
    },
    {
      title: 'Finish the scan',
      tag: 'Step',
      body: [
        'Index 5: max(−5, 5 − 5) = 0. Index 6: max(3, 0 + 3) = **3**.',
        'Neither beats 5, so best is unchanged when the loop ends.',
      ],
      lines: [3, 5, 6],
      scene: at(6),
      panel: rows(6, 'max(3, 3)'),
    },
    {
      title: 'Answer: 4, −1, 2',
      tag: 'Result',
      body: [
        'The largest sum is **5**, from indices 2–4. One pass with two numbers: **O(n)** time and **O(1)** extra space.',
        'The `cur` row is drawn only for teaching; the real algorithm keeps just the latest value.',
      ],
      lines: [7],
      scene: [
        arr({ tones: { 2: 'mint', 3: 'mint', 4: 'mint' }, range: { from: 2, to: 4, label: 'sum 5', tone: 'mint' } }),
        curRow(6, { tones: { 4: 'mint' }, pointers: [{ i: 4, label: 'best 5', tone: 'dark' }] }),
      ],
      panel: [
        { label: 'best', sub: 'indices 2–4', value: 5, hot: true },
        { label: 'time', sub: 'one pass', value: 'O(n)' },
        { label: 'space', sub: 'cur + best', value: 'O(1)' },
      ],
    },
  ],
}
