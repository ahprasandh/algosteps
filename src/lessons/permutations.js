// Permutations of [1, 2, 3] by choose / recurse / un-choose, tracked with a used[] array.
const nums = [1, 2, 3]
const ALL = ['123', '132', '213', '231', '312', '321']

// path: current partial permutation, e.g. [1, 3]; found: how many recorded; hot: index of nums just touched
function scene(path, found, { hot = null, undo = false } = {}) {
  const used = nums.map((n) => path.includes(n))
  return [
    {
      type: 'array', id: 'nums', title: 'nums', index: false,
      cells: nums.map((n, i) => ({ v: n, tone: i === hot ? (undo ? 'blush' : 'accent') : used[i] ? 'dim' : 'stone' })),
    },
    {
      type: 'array', id: 'used', title: 'used', at: [-78, 45],
      cells: used.map((u, i) => ({ v: u ? 'T' : 'F', tone: i === hot ? (undo ? 'blush' : 'accent') : u ? 'dark' : 'stone' })),
    },
    {
      type: 'array', id: 'path', title: 'path', at: [0, 150], index: false,
      cells: [0, 1, 2].map((i) => (i < path.length ? { v: path[i], tone: i === path.length - 1 && !undo ? 'accent' : 'stone' } : { v: '', tone: 'ghost' })),
    },
    {
      type: 'array', id: 'out', title: 'found', at: [0, 260], index: false,
      cells: ALL.map((p, i) => (i < found ? { v: p, tone: i === found - 1 && path.length === 3 ? 'accent' : 'mint' } : { v: '', tone: 'ghost' })),
    },
  ]
}

export default {
  panelTitle: 'Recursion',
  code: [
    'permute(path):',
    '    if length(path) = n:',
    '        record(copy of path); return',
    '    for i from 0 to n − 1:',
    '        if used[i]: continue',
    '        used[i] ← true; path.push(nums[i])    // choose',
    '        permute(path)                         // recurse',
    '        path.pop(); used[i] ← false           // un-choose',
  ],
  steps: [
    {
      title: 'Every possible order',
      tag: 'Concept',
      body: [
        'List every ordering of 1, 2, 3. There are 3 choices for the first slot, 2 for the second, 1 for the last: 3! = **6** orders.',
        'We build each order one slot at a time and keep a `used` array so no number is placed twice.',
      ],
      picture: 'Seating three guests: pick who sits first, then who sits next from whoever is left.',
      lines: [1],
      scene: scene([], 0),
      panel: [
        { label: 'n', sub: 'numbers', value: 3 },
        { label: 'orders', sub: 'n!', value: 6 },
      ],
    },
    {
      title: 'Choose 1 first',
      tag: 'Choose',
      body: ['The loop starts at index 0. 1 is not used yet, so **choose** it: mark `used[0] = T` and push 1 onto the path.'],
      lines: [4, 5, 6],
      scene: scene([1], 0, { hot: 0 }),
      panel: [
        { label: 'path', sub: 'so far', value: '1', hot: true },
        { label: 'depth', sub: 'slots filled', value: 1 },
      ],
    },
    {
      title: 'Recurse to a full order',
      tag: 'Base case',
      body: [
        'Inside the call, 1 is skipped because it is used, so 2 is chosen; one level deeper only 3 is free.',
        'The path is full: record **123**.',
      ],
      lines: [2, 3, 7],
      scene: scene([1, 2, 3], 1, { hot: 2 }),
      panel: [
        { label: 'path', sub: 'recorded', value: '123', hot: true },
        { label: 'found', sub: 'so far', value: 1 },
      ],
    },
    {
      title: 'Un-choose 3 and 2',
      tag: 'Un-choose',
      body: [
        'The call returns. **Un-choose** 3: pop it and set `used[2] = F`. Its loop ends, so we return again and un-choose 2 too.',
        'The state is back to exactly how it was after choosing 1.',
      ],
      lines: [8],
      scene: scene([1], 1, { hot: 1, undo: true }),
      panel: [
        { label: 'path', sub: 'after undo', value: '1', hot: true },
        { label: 'used', sub: 'free again', value: '2, 3' },
      ],
    },
    {
      title: 'Try 3 in the second slot',
      tag: 'Choose',
      body: ['The loop at depth 1 moves on to index 2: choose 3, then recurse. Only 2 is free now, so the path becomes **132**. Record it.'],
      lines: [4, 5, 6, 7],
      scene: scene([1, 3, 2], 2, { hot: 1 }),
      panel: [
        { label: 'path', sub: 'recorded', value: '132', hot: true },
        { label: 'found', sub: 'so far', value: 2 },
      ],
    },
    {
      title: 'Undo all the way to the top',
      tag: 'Un-choose',
      body: [
        'Nothing else starts with 1. Un-choose 2, 3 and finally 1, so every `used` slot is F again.',
        'The top-level loop moves to index 1 and chooses **2** for the first slot.',
      ],
      lines: [8, 4, 6],
      scene: scene([2], 2, { hot: 1 }),
      panel: [
        { label: 'path', sub: 'new start', value: '2', hot: true },
        { label: 'found', sub: 'so far', value: 2 },
      ],
    },
    {
      title: 'The same pattern repeats',
      tag: 'Recurse',
      body: [
        'Starting with 2 gives **213** and **231**; starting with 3 gives **312** and **321**.',
        'Each time: choose, recurse, un-choose. The `used` array always matches the path exactly.',
      ],
      lines: [6, 7, 8],
      scene: scene([3, 2, 1], 6, { hot: 0 }),
      panel: [
        { label: 'path', sub: 'last one', value: '321', hot: true },
        { label: 'found', sub: 'all of them', value: 6 },
      ],
    },
    {
      title: 'All 6 orders',
      tag: 'Result',
      body: [
        'After the final un-choose, the path is empty and `used` is all F, ready for nothing more. All 3! = 6 orders are recorded.',
        'There are n! full paths and each copy costs n, so the time is **O(n · n!)**. Path and used take O(n) extra space.',
      ],
      lines: [3],
      scene: scene([], 6),
      panel: [
        { label: 'orders', sub: '3!', value: 6, hot: true },
        { label: 'time', sub: 'leaves × copy', value: 'n · n!' },
        { label: 'space', sub: 'path + used', value: 'O(n)' },
      ],
    },
  ],
}
