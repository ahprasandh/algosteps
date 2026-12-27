// Data lesson example. See AUTHORING.md for the full layer reference.
const vals = [7, 2, 9, 4, 1, 8]
const arr = (extra = {}) => ({ type: 'array', id: 'a', title: 'arr', cells: vals, ...extra })

export default {
  panelTitle: 'Array',
  code: [
    'arr ← [7, 2, 9, 4, 1, 8]',
    'x ← arr[3]                 // jump straight there',
    'arr[3] ← 5                 // overwrite in place',
    'for i from 0 to n − 1:',
    '    if arr[i] = target: return i',
    'insert(arr, 1, 6)          // shift everything right',
  ],
  steps: [
    {
      title: 'Values side by side',
      tag: 'Concept',
      body: [
        'An **array** stores its values in one unbroken run of memory, packed next to each other.',
        'Every slot has a position number called its **index**. Counting starts at 0, so six items use indices 0 to 5.',
      ],
      picture: 'A row of numbered parking spaces along one curb.',
      lines: [1],
      scene: [arr()],
      panel: [
        { label: 'length', sub: 'items stored', value: 6 },
        { label: 'first', sub: 'index 0', value: 7 },
        { label: 'last', sub: 'index 5', value: 8 },
      ],
    },
    {
      title: 'Jump straight to any slot',
      tag: 'Access',
      body: [
        'Because the slots are equally sized and contiguous, the address of `arr[3]` is just **start + 3 × slot size**.',
        'One multiplication and one read, no matter how long the array is: **O(1)**.',
      ],
      lines: [2],
      scene: [arr({ hot: [3], pointers: [{ i: 3, label: 'arr[3]', tone: 'accent' }] })],
      panel: [{ label: 'x', sub: 'read arr[3]', value: 4, hot: true }],
    },
    {
      title: 'Overwrite in place',
      tag: 'Update',
      body: ['Writing works the same way: compute the address, store the new value. Also **O(1)**.'],
      lines: [3],
      scene: [{ ...arr({ hot: [3] }), cells: [7, 2, 9, 5, 1, 8] }],
      panel: [{ label: 'arr[3]', sub: 'was 4', value: 5, hot: true }],
    },
    {
      title: 'Searching means looking',
      tag: 'Search',
      body: [
        'Looking for the value 1? The array has no idea where it is, so we check slots one by one from the left.',
      ],
      lines: [4, 5],
      scene: [{ ...arr({ range: { from: 0, to: 2, label: 'checked' }, pointers: [{ i: 3, label: 'i' }] }), cells: [7, 2, 9, 5, 1, 8] }],
      panel: [{ label: 'target', sub: 'looking for', value: 1 }, { label: 'i', sub: 'current index', value: 3, hot: true }],
    },
    {
      title: 'Found it',
      tag: 'Search',
      body: ['Index 4 holds 1. In the worst case we check all n slots, so a plain search is **O(n)**.'],
      lines: [5],
      scene: [{ ...arr({ hot: [4], range: { from: 0, to: 3, label: 'checked' }, pointers: [{ i: 4, label: 'i', tone: 'accent' }] }), cells: [7, 2, 9, 5, 1, 8] }],
      panel: [{ label: 'result', sub: 'index of 1', value: 4, hot: true }],
    },
    {
      title: 'Inserting in the middle',
      tag: 'Insert',
      body: [
        'To put 6 at index 1, every value from index 1 onward must slide one slot to the right first.',
        'The slots are fixed, so there is no gap to drop it into.',
      ],
      lines: [6],
      scene: [{ type: 'array', id: 'a', title: 'arr', cells: [7, { v: 2, lift: 14 }, { v: 9, lift: 14 }, { v: 5, lift: 14 }, { v: 1, lift: 14 }, { v: 8, lift: 14 }, { v: '', tone: 'ghost' }], range: { from: 1, to: 5, label: 'shift right' } }],
      panel: [{ label: 'moves', sub: 'values shifted', value: 5, hot: true }],
    },
    {
      title: 'Insertion costs O(n)',
      tag: 'Insert',
      body: [
        'After the shift, 6 drops into index 1. Inserting near the front moves almost everything, so it is **O(n)**.',
        'Fast reads, slow inserts: that trade-off is what every other structure in this course is reacting to.',
      ],
      lines: [6],
      scene: [{ type: 'array', id: 'a', title: 'arr', cells: [7, 6, 2, 9, 5, 1, 8], hot: [1] }],
      panel: [{ label: 'length', sub: 'items stored', value: 7, hot: true }],
    },
  ],
}
