// Two pointers: find a pair with a given sum in a sorted array by walking inward from both ends.
const vals = [1, 3, 4, 6, 8, 11]
const TARGET = 10

// tones: cells outside [lo, hi] are out of play
const frame = (lo, hi, extra = {}) => {
  const tones = {}
  vals.forEach((_, i) => { if (i < lo || i > hi) tones[i] = 'dim' })
  return {
    type: 'array', id: 'a', title: 'arr', cells: vals, tones,
    hot: [lo, hi],
    pointers: [{ i: lo, label: 'lo', tone: 'accent' }, { i: hi, label: 'hi', tone: 'accent' }],
    ...extra,
  }
}
const sumRows = (lo, hi, hotRow) => [
  { label: 'lo, hi', sub: 'indices', value: `${lo}, ${hi}` },
  { label: 'sum', sub: `${vals[lo]} + ${vals[hi]}`, value: vals[lo] + vals[hi], hot: hotRow === 'sum' },
  { label: 'target', sub: 'wanted sum', value: TARGET },
]

export default {
  panelTitle: 'Pair search',
  code: [
    'pairSum(arr, target):        // arr is sorted',
    '    lo ← 0, hi ← n − 1',
    '    while lo < hi:',
    '        s ← arr[lo] + arr[hi]',
    '        if s = target: return (lo, hi)',
    '        if s < target: lo ← lo + 1    // need bigger',
    '        else: hi ← hi − 1             // need smaller',
    '    return none',
  ],
  steps: [
    {
      title: 'Find two that add to 10',
      tag: 'Concept',
      body: [
        'Given the **sorted** array below, find two values that add up to 10.',
        'Trying every pair takes O(n²) checks. Because the values are sorted, we can do it in one pass with **two pointers**, one at each end.',
      ],
      picture: 'Two people walking toward each other along a row of seats, adjusting until they meet the right spot.',
      lines: [1],
      scene: [{ type: 'array', id: 'a', title: 'arr', cells: vals }],
      panel: [
        { label: 'n', sub: 'items', value: 6 },
        { label: 'target', sub: 'wanted sum', value: TARGET, hot: true },
      ],
    },
    {
      title: 'Start at both ends',
      tag: 'Step',
      body: [
        '`lo` starts at the smallest value (1) and `hi` at the largest (11). Their sum is 1 + 11 = **12**.',
        '12 is too big. The only way to shrink the sum is to move `hi` left onto a smaller value.',
      ],
      lines: [2, 4, 7],
      scene: [frame(0, 5)],
      panel: sumRows(0, 5, 'sum'),
    },
    {
      title: 'hi steps left to 8',
      tag: 'Compare',
      body: [
        'Now 1 + 8 = **9**, which is too small. Moving `lo` right is the only way to grow the sum.',
        'Notice 11 is now faded: it was too big even with the smallest partner, so it can never be part of the answer.',
      ],
      lines: [4, 6],
      scene: [frame(0, 4)],
      panel: sumRows(0, 4, 'sum'),
    },
    {
      title: 'lo steps right to 3',
      tag: 'Compare',
      body: [
        'Now 3 + 8 = **11**, one too many. Move `hi` left again.',
        'Value 1 is ruled out for the same reason: even paired with the biggest remaining value, it fell short.',
      ],
      lines: [4, 7],
      scene: [frame(1, 4)],
      panel: sumRows(1, 4, 'sum'),
    },
    {
      title: 'hi steps left to 6',
      tag: 'Compare',
      body: [
        'Now 3 + 6 = **9**, one short. Move `lo` right.',
        'Each comparison throws away one value for good, so the live range shrinks by one every time.',
      ],
      lines: [4, 6],
      scene: [frame(1, 3)],
      panel: sumRows(1, 3, 'sum'),
    },
    {
      title: 'Pair found',
      tag: 'Found',
      body: [
        'Now 4 + 6 = **10**, exactly the target. Return the indices (2, 3).',
      ],
      lines: [4, 5],
      scene: [frame(2, 3, { hot: [], tones: { 0: 'dim', 1: 'dim', 2: 'mint', 3: 'mint', 4: 'dim', 5: 'dim' }, pointers: [{ i: 2, label: 'lo' }, { i: 3, label: 'hi' }] })],
      panel: [
        { label: 'lo, hi', sub: 'indices', value: '2, 3', hot: true },
        { label: 'sum', sub: '4 + 6', value: 10 },
        { label: 'target', sub: 'wanted sum', value: TARGET },
      ],
    },
    {
      title: 'Why nothing is missed',
      tag: 'Insight',
      body: [
        'When a sum is too big, `arr[hi]` paired with anything at or right of `lo` is even bigger, so dropping `hi` is safe. The same logic, mirrored, makes dropping `lo` safe.',
        'If the pointers ever meet without a match, no pair exists.',
      ],
      lines: [3, 8],
      scene: [{
        type: 'array', id: 'a', title: 'arr', cells: vals,
        tones: { 0: 'dim', 1: 'dim', 4: 'dim', 5: 'dim', 2: 'mint', 3: 'mint' },
        range: { from: 2, to: 3, label: 'still in play' },
      }],
      panel: [
        { label: 'ruled out', sub: 'values dropped', value: 4 },
        { label: 'checks', sub: 'sums computed', value: 5, hot: true },
      ],
    },
    {
      title: 'One pass, no extra memory',
      tag: 'Result',
      body: [
        'Each step moves one pointer inward, so there are at most n − 1 checks: **O(n)** time and **O(1)** extra space.',
        'The same idea powers reversing in place, merging sorted lists and removing duplicates.',
      ],
      lines: [2, 3],
      scene: [{ type: 'array', id: 'a', title: 'arr', cells: vals, tones: { 2: 'mint', 3: 'mint' }, pointers: [{ i: 2, label: '4 + 6 = 10', tone: 'dark' }] }],
      panel: [
        { label: 'time', sub: 'one pass', value: 'O(n)', hot: true },
        { label: 'space', sub: 'two indices', value: 'O(1)' },
      ],
    },
  ],
}
