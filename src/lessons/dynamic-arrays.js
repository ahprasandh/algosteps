// Dynamic array: a fixed block with spare room that is swapped for a block twice as big when full.
const COS = Math.cos(Math.PI / 6)
// plan position for a layer shifted by (dx, dy) in world units relative to the first layer
const shift = (dx, dy) => [(dx - dy) * COS, (dx + dy) / 2]
const NEW_AT = shift(0, 100)

const g = { v: '', tone: 'ghost' }
const ghosts = (k) => Array.from({ length: k }, () => ({ ...g }))
const old = (cells, extra = {}) => ({ type: 'array', id: 'old', title: 'cap 4', cells, ...extra })
const big = (cells, extra = {}) => ({ type: 'array', id: 'new', title: 'cap 8', at: NEW_AT, cells, ...extra })

export default {
  panelTitle: 'Dynamic array',
  code: [
    'append(x):',
    '    if length = capacity:',
    '        bigger ← new block of size 2 × capacity',
    '        copy items 0 … length − 1 into bigger',
    '        data ← bigger, capacity ← 2 × capacity',
    '    data[length] ← x',
    '    length ← length + 1',
  ],
  steps: [
    {
      title: 'Length vs capacity',
      tag: 'Concept',
      body: [
        'A plain array cannot grow. A **dynamic array** fakes growth by reserving more slots than it needs right now.',
        'Two numbers describe it: **length** (slots in use, here 3) and **capacity** (slots reserved, here 4). The dashed slot is paid for but empty.',
      ],
      picture: 'Booking a table for four when only three friends have arrived so far.',
      lines: [1],
      scene: [old([5, 8, 3, { ...g }], { range: { from: 0, to: 2, label: 'length 3' } })],
      panel: [
        { label: 'length', sub: 'slots in use', value: 3 },
        { label: 'capacity', sub: 'slots reserved', value: 4 },
      ],
    },
    {
      title: 'Append while there is room',
      tag: 'Append',
      body: [
        'Appending 6: the length (3) is below the capacity (4), so 6 drops straight into slot 3 and length becomes 4.',
        'No other value moves. This common case is **O(1)**.',
      ],
      lines: [2, 6, 7],
      scene: [old([5, 8, 3, 6], { hot: [3], pointers: [{ i: 3, label: 'append 6', tone: 'accent' }] })],
      panel: [
        { label: 'length', sub: 'slots in use', value: 4, hot: true },
        { label: 'capacity', sub: 'slots reserved', value: 4 },
      ],
    },
    {
      title: 'The block is full',
      tag: 'Check',
      body: [
        'Now we want to append 1, but length equals capacity: 4 = 4. There is no slot to write into, and the memory right after the block may belong to something else.',
      ],
      lines: [2],
      scene: [old([5, 8, 3, 6], { tone: 'dark', pointers: [{ i: 3, label: 'full', tone: 'accent' }] })],
      panel: [
        { label: 'length', sub: 'slots in use', value: 4 },
        { label: 'capacity', sub: 'slots reserved', value: 4, hot: true },
        { label: 'next', sub: 'value to add', value: 1 },
      ],
    },
    {
      title: 'Reserve a block twice as big',
      tag: 'Grow',
      body: [
        'We ask for a **new block** with double the capacity: 8 slots. Right now every one of them is empty.',
      ],
      lines: [3],
      scene: [
        old([5, 8, 3, 6], { tone: 'dark' }),
        big(ghosts(8), { range: { from: 0, to: 7, label: 'capacity 8', tone: 'ghost' } }),
      ],
      panel: [
        { label: 'old cap', sub: 'current block', value: 4 },
        { label: 'new cap', sub: '2 × 4', value: 8, hot: true },
      ],
    },
    {
      title: 'Copy every item across',
      tag: 'Copy',
      body: [
        'Each of the 4 items is **copied** into the same index of the new block. This is the expensive part: it costs one move per item, O(n).',
      ],
      lines: [4],
      scene: [
        old([5, 8, 3, 6], { tone: 'dim' }),
        big([5, 8, 3, 6, ...ghosts(4)], { range: { from: 0, to: 3, label: 'copied 4' } }),
      ],
      panel: [
        { label: 'copies', sub: 'moves this grow', value: 4, hot: true },
        { label: 'new cap', sub: 'slots reserved', value: 8 },
      ],
    },
    {
      title: 'Drop the old block, append',
      tag: 'Append',
      body: [
        'The old block is released and the array now points at the new one. Now 1 goes into slot 4, just like a normal append.',
        'Length is 5, capacity is 8, and the next three appends need no copying at all.',
      ],
      lines: [5, 6, 7],
      scene: [
        big([5, 8, 3, 6, 1, ...ghosts(3)], { hot: [4], pointers: [{ i: 4, label: 'append 1', tone: 'accent' }], range: { from: 5, to: 7, label: 'spare 3', tone: 'ghost' } }),
      ],
      panel: [
        { label: 'length', sub: 'slots in use', value: 5, hot: true },
        { label: 'capacity', sub: 'slots reserved', value: 8 },
      ],
    },
    {
      title: 'Why the average is O(1)',
      tag: 'Amortized',
      body: [
        'Fill these 8 slots one append at a time from an empty array with capacity 1. Each bar is the work for that append: 1 write, plus the copies when it hit a full block.',
        'The costs are 1, 2, 3, 1, 5, 1, 1, 1: 15 units for 8 appends. Copies happen at sizes 1, 2, 4, which add up to less than n, so the total stays under **2n**.',
      ],
      lines: [2, 3, 4],
      scene: [
        {
          type: 'array', id: 'new', at: NEW_AT, title: 'cost', bars: true, barScale: 7,
          cells: [1, 2, 3, 1, 5, 1, 1, 1], tones: { 1: 'accent', 2: 'accent', 4: 'accent' },
          labels: ['#1', '#2', '#3', '#4', '#5', '#6', '#7', '#8'],
        },
      ],
      panel: [
        { label: 'appends', sub: 'n', value: 8 },
        { label: 'total', sub: 'work units', value: 15, hot: true },
        { label: 'average', sub: 'per append', value: '< 2' },
      ],
    },
    {
      title: 'Cost of a dynamic array',
      tag: 'Result',
      body: [
        'Reading or writing by index stays **O(1)**. A single append is O(n) in the rare moment it grows, but **amortized O(1)** across many appends.',
        'Space is O(n): at worst about half the slots sit empty right after a grow.',
      ],
      lines: [6, 7],
      scene: [
        big([5, 8, 3, 6, 1, ...ghosts(3)], { range: { from: 0, to: 4, label: 'length 5' }, tones: { 4: 'mint' } }),
      ],
      panel: [
        { label: 'index', sub: 'read/write', value: 'O(1)' },
        { label: 'append', sub: 'amortized', value: 'O(1)', hot: true },
        { label: 'grow', sub: 'one copy', value: 'O(n)' },
      ],
    },
  ],
}
