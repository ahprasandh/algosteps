// Binary search on one sorted array of 9 values. Target 26 (found), then 25 (missing).
const vals = [3, 8, 12, 17, 21, 26, 30, 35, 41]

// Draw the array with the live window [lo, hi] highlighted and everything outside it dimmed.
const arr = ({ lo, hi, mid, found, tones = {}, extra = {} }) => {
  const t = { ...tones }
  vals.forEach((_, i) => {
    if (i < lo || i > hi) t[i] = 'dim'
  })
  if (mid !== undefined) t[mid] = found ? 'mint' : 'accent'
  const pointers = []
  if (lo <= vals.length - 1) pointers.push({ i: lo, label: 'lo' })
  if (hi >= 0) pointers.push({ i: hi, label: 'hi' })
  if (mid !== undefined) pointers.push({ i: mid, label: 'mid', tone: 'accent' })
  return {
    type: 'array', id: 'a', title: 'a', cells: vals, tones: t, pointers,
    range: lo <= hi ? { from: lo, to: hi, label: 'window' } : undefined,
    ...extra,
  }
}

export default {
  panelTitle: 'Search window',
  code: [
    'binarySearch(a, target):',
    '    lo ← 0, hi ← n − 1',
    '    while lo ≤ hi:',
    '        mid ← (lo + hi) / 2        // round down',
    '        if a[mid] = target: return mid',
    '        if a[mid] < target: lo ← mid + 1',
    '        else: hi ← mid − 1',
    '    return −1                      // lo is where it would go',
  ],
  steps: [
    {
      title: 'A sorted row, one target',
      tag: 'Concept',
      body: [
        'We want the index of **26** in a sorted array of 9 values.',
        'Checking left to right would work, but sorting gives us a shortcut: **binary search** keeps a window `lo..hi` that must contain the target if it is there at all. At the start the window is the whole array.',
      ],
      picture: 'Guessing a number between 1 and 100 when someone tells you "higher" or "lower".',
      lines: [1, 2],
      scene: [arr({ lo: 0, hi: 8 })],
      panel: [
        { label: 'target', sub: 'looking for', value: 26 },
        { label: 'lo', sub: 'left edge', value: 0, hot: true },
        { label: 'hi', sub: 'right edge', value: 8, hot: true },
      ],
    },
    {
      title: 'Probe the middle',
      tag: 'Compare',
      body: [
        'Look at the middle of the window: `mid = (0 + 8) / 2 = 4`, and `a[4]` is **21**.',
        'One comparison tells us which half can still hold 26.',
      ],
      lines: [3, 4],
      scene: [arr({ lo: 0, hi: 8, mid: 4 })],
      panel: [
        { label: 'lo', sub: 'left edge', value: 0 },
        { label: 'hi', sub: 'right edge', value: 8 },
        { label: 'mid', sub: 'a[mid] = 21', value: 4, hot: true },
      ],
    },
    {
      title: 'Throw away the left half',
      tag: 'Discard',
      body: [
        '21 is smaller than 26. The array is sorted, so everything at or left of index 4 is also too small.',
        'Move `lo` to `mid + 1 = 5`. Five values are **discarded** without ever being looked at.',
      ],
      lines: [6],
      scene: [arr({ lo: 5, hi: 8 })],
      panel: [
        { label: 'lo', sub: 'mid + 1', value: 5, hot: true },
        { label: 'hi', sub: 'right edge', value: 8 },
        { label: 'left', sub: 'candidates', value: 4 },
      ],
    },
    {
      title: 'Too big: go left',
      tag: 'Compare',
      body: [
        'New middle: `(5 + 8) / 2 = 6`, and `a[6]` is **30**. That is bigger than 26, so 26 can only be to its left.',
        'Move `hi` to `mid − 1 = 5`.',
      ],
      lines: [4, 7],
      scene: [arr({ lo: 5, hi: 8, mid: 6 })],
      panel: [
        { label: 'lo', sub: 'left edge', value: 5 },
        { label: 'mid', sub: 'a[mid] = 30', value: 6, hot: true },
        { label: 'next hi', sub: 'mid − 1', value: 5 },
      ],
    },
    {
      title: 'Found it',
      tag: 'Found',
      body: [
        'Now `lo = hi = 5`, so `mid = 5` and `a[5]` is **26**. Return index 5.',
        'It took 3 probes to search 9 values.',
      ],
      lines: [5],
      scene: [arr({ lo: 5, hi: 5, mid: 5, found: true, extra: { pointers: [{ i: 5, label: 'lo = hi = mid', tone: 'accent' }] } })],
      panel: [
        { label: 'mid', sub: 'a[mid] = 26', value: 5, hot: true },
        { label: 'probes', sub: 'comparisons made', value: 3 },
      ],
    },
    {
      title: 'When the value is missing',
      tag: 'Edge case',
      body: [
        'Search for **25** instead. The same probes happen (21, then 30), and then 26 at index 5 is too big, so `hi` drops to 4.',
        'Now `lo = 5` is past `hi = 4`: the window is empty and we return −1. Bonus: `lo` is exactly where 25 would be inserted to keep the array sorted.',
      ],
      lines: [3, 7, 8],
      scene: [arr({ lo: 5, hi: 4, extra: { range: { from: 4, to: 5, label: '25 goes here' } } })],
      panel: [
        { label: 'target', sub: 'looking for', value: 25 },
        { label: 'lo', sub: 'insert point', value: 5, hot: true },
        { label: 'hi', sub: 'crossed lo', value: 4 },
        { label: 'result', sub: 'not found', value: -1 },
      ],
    },
    {
      title: 'Halving is fast',
      tag: 'Result',
      body: [
        'Each probe halves the window: 9 → 4 → 2 → 1. A million sorted values need only about 20 probes.',
        'Binary search runs in **O(log n)** time and O(1) extra space. The catch: the data must already be sorted.',
      ],
      lines: [3, 4],
      scene: [arr({ lo: 0, hi: 8, mid: 5, found: true, extra: { pointers: [{ i: 5, label: '26 at index 5', tone: 'accent' }], range: undefined } })],
      panel: [
        { label: 'time', sub: 'probes', value: 'O(log n)', hot: true },
        { label: 'space', sub: 'extra memory', value: 'O(1)' },
        { label: 'n = 10⁶', sub: 'probes needed', value: '~20' },
      ],
    },
  ],
}
