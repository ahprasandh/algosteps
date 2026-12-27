// Sliding window: best sum of any 3 consecutive values, keeping a running sum as the window slides.
const vals = [2, 1, 5, 1, 3, 2]
const K = 3

const win = (from, extra = {}) => ({
  type: 'array', id: 'a', title: 'arr', cells: vals,
  range: { from, to: from + K - 1, label: `sum ${vals.slice(from, from + K).reduce((a, b) => a + b, 0)}` },
  ...extra,
})

export default {
  panelTitle: 'Window',
  code: [
    'maxWindow(arr, k):',
    '    sum ← arr[0] + … + arr[k − 1]',
    '    best ← sum',
    '    for r from k to n − 1:',
    '        sum ← sum + arr[r] − arr[r − k]   // one in, one out',
    '        best ← max(best, sum)',
    '    return best',
  ],
  steps: [
    {
      title: 'Best run of three',
      tag: 'Concept',
      body: [
        'We want the largest sum of any **3 consecutive** values in this array.',
        'There are 4 such runs. Adding up each one from scratch costs k work per run, O(n·k) in total.',
      ],
      picture: 'A magnifying glass of fixed width gliding along a line of text.',
      lines: [1],
      scene: [{ type: 'array', id: 'a', title: 'arr', cells: vals }],
      panel: [
        { label: 'n', sub: 'items', value: 6 },
        { label: 'k', sub: 'window size', value: K, hot: true },
      ],
    },
    {
      title: 'The first window',
      tag: 'Setup',
      body: [
        'Add up the first three values once: 2 + 1 + 5 = **8**. That is our starting sum and our best so far.',
        'The highlighted band is the **window**.',
      ],
      lines: [2, 3],
      scene: [win(0)],
      panel: [
        { label: 'sum', sub: 'window 0–2', value: 8, hot: true },
        { label: 'best', sub: 'so far', value: 8 },
      ],
    },
    {
      title: 'Overlap is wasted work',
      tag: 'Insight',
      body: [
        'The next window covers indices 1–3. It shares **1 and 5** with the first one.',
        'Re-adding the shared part is pointless. Only the edges change: one value enters on the right, one leaves on the left.',
      ],
      lines: [4],
      scene: [win(0, { tones: { 0: 'dark', 3: 'accent' }, pointers: [{ i: 0, label: 'leaves', tone: 'dark' }, { i: 3, label: 'enters', tone: 'accent' }] })],
      panel: [
        { label: 'shared', sub: 'indices 1–2', value: 6 },
        { label: 'leaving', sub: 'arr[0]', value: 2 },
        { label: 'entering', sub: 'arr[3]', value: 1 },
      ],
    },
    {
      title: 'Slide one: in 1, out 2',
      tag: 'Slide',
      body: [
        'New sum = 8 + 1 − 2 = **7**. Two operations instead of three additions.',
        '7 is less than 8, so best stays 8.',
      ],
      lines: [5, 6],
      scene: [win(1, { tones: { 0: 'dim', 3: 'accent' }, pointers: [{ i: 3, label: 'r', tone: 'accent' }] })],
      panel: [
        { label: 'sum', sub: '8 + 1 − 2', value: 7, hot: true },
        { label: 'best', sub: 'so far', value: 8 },
      ],
    },
    {
      title: 'Slide two: in 3, out 1',
      tag: 'Slide',
      body: [
        'New sum = 7 + 3 − 1 = **9**. That beats 8, so best becomes 9.',
      ],
      lines: [5, 6],
      scene: [win(2, { tones: { 1: 'dim', 4: 'accent' }, pointers: [{ i: 4, label: 'r', tone: 'accent' }] })],
      panel: [
        { label: 'sum', sub: '7 + 3 − 1', value: 9, hot: true },
        { label: 'best', sub: 'new record', value: 9, hot: true },
      ],
    },
    {
      title: 'Slide three: in 2, out 5',
      tag: 'Slide',
      body: [
        'New sum = 9 + 2 − 5 = **6**. Lower than 9, so best stays 9.',
        'The right edge has reached the end of the array, so the loop stops.',
      ],
      lines: [5, 6],
      scene: [win(3, { tones: { 2: 'dim', 5: 'accent' }, pointers: [{ i: 5, label: 'r', tone: 'accent' }] })],
      panel: [
        { label: 'sum', sub: '9 + 2 − 5', value: 6, hot: true },
        { label: 'best', sub: 'so far', value: 9 },
      ],
    },
    {
      title: 'Best window is 5, 1, 3',
      tag: 'Result',
      body: [
        'The winning window is indices 2–4 with sum **9**. Each value entered once and left once, so the work is **O(n)** time and **O(1)** extra space.',
        'Variable-size windows use the same idea: grow the right edge, and shrink the left edge whenever the window breaks a rule.',
      ],
      lines: [7],
      scene: [{
        type: 'array', id: 'a', title: 'arr', cells: vals,
        tones: { 2: 'mint', 3: 'mint', 4: 'mint' },
        range: { from: 2, to: 4, label: 'best 9', tone: 'mint' },
      }],
      panel: [
        { label: 'best', sub: 'indices 2–4', value: 9, hot: true },
        { label: 'time', sub: 'one pass', value: 'O(n)' },
        { label: 'space', sub: 'sum + best', value: 'O(1)' },
      ],
    },
  ],
}
