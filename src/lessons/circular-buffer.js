// Circular buffer with capacity 5: write 4, 7, 1; read twice; write 8, 6, 2, 9 (wraps, fills); read once.
const G = { v: '', tone: 'ghost' }
const buf = (slots, head, tail, extra = {}) => ({
  type: 'array',
  id: 'b',
  title: 'buf',
  cells: slots.map((v) => (v === null ? G : v)),
  pointers: [{ i: head, label: 'head' }, { i: tail, label: 'tail', tone: 'accent' }],
  ...extra,
})
const out = (v) => ({ type: 'block', id: 'out', at: [-150, 60], v, w: 40, h: 18, tone: 'blush' })
const outTag = (text) => ({ type: 'tag', id: 'outt', at: [-130, 60], z: 18, text, tone: 'quiet', dx: -20, dy: -34 })
const note = (text, tone = 'quiet') => ({ type: 'tag', id: 'note', at: [100, 120], z: 0, text, tone, dx: 0, dy: 40 })

export default {
  panelTitle: 'Ring',
  code: [
    'write(buf, x):',
    '    if count = cap: error "full"',
    '    buf[tail] ← x',
    '    tail ← (tail + 1) mod cap',
    '    count ← count + 1',
    'read(buf):',
    '    if count = 0: error "empty"',
    '    x ← buf[head]',
    '    head ← (head + 1) mod cap',
    '    count ← count − 1',
    '    return x',
  ],
  steps: [
    {
      title: 'A queue that wraps around',
      tag: 'Concept',
      body: [
        'A plain array queue leaks slots: once `front` moves past a slot, it is never used again. A **circular buffer** fixes that by treating the array as a ring.',
        'Here the capacity is 5. `head` is where the next read comes from, `tail` is where the next write goes, and `count` says how many items are stored.',
      ],
      picture: 'A revolving sushi belt: plates go round and round, and empty spots come back to the chef.',
      lines: [1, 6],
      scene: [buf([null, null, null, null, null], 0, 0)],
      panel: [
        { label: 'head', sub: 'next read', value: 0 },
        { label: 'tail', sub: 'next write', value: 0 },
        { label: 'count', sub: 'of 5', value: 0 },
      ],
    },
    {
      title: 'Write 4, 7, 1',
      tag: 'Write',
      body: [
        'Each **write** stores the value at `tail`, then moves `tail` forward one slot. After writing 4, 7 and 1, slots 0–2 are filled.',
        '`tail` now sits on slot 3, the first free spot.',
      ],
      lines: [3, 4, 5],
      scene: [buf([4, 7, 1, null, null], 0, 3, { hot: [0, 1, 2] })],
      panel: [
        { label: 'head', sub: 'next read', value: 0 },
        { label: 'tail', sub: 'next write', value: 3, hot: true },
        { label: 'count', sub: 'of 5', value: 3 },
      ],
    },
    {
      title: 'Read 4, then 7',
      tag: 'Read',
      body: [
        'Each **read** takes the value at `head` and moves `head` forward. Two reads return 4 and then 7, oldest first, just like a queue.',
        'Slots 0 and 1 are free again. This time they will be reused.',
      ],
      lines: [8, 9, 10, 11],
      scene: [buf([null, null, 1, null, null], 2, 3), out(7), outTag('read 4, 7')],
      panel: [
        { label: 'head', sub: 'next read', value: 2, hot: true },
        { label: 'tail', sub: 'next write', value: 3 },
        { label: 'count', sub: 'of 5', value: 1 },
      ],
    },
    {
      title: 'Write 8, 6: tail wraps',
      tag: 'Wrap',
      body: [
        '8 goes into slot 3 and 6 into slot 4, the last slot. Moving on, `tail` becomes (4 + 1) **mod** 5 = 0.',
        'The modulo is the whole trick: stepping past the end lands back on slot 0.',
      ],
      lines: [3, 4],
      scene: [buf([null, null, 1, 8, 6], 2, 0, { hot: [3, 4] }), note('(4 + 1) mod 5 = 0', 'accent')],
      panel: [
        { label: 'head', sub: 'next read', value: 2 },
        { label: 'tail', sub: '(4+1) mod 5', value: 0, hot: true },
        { label: 'count', sub: 'of 5', value: 3 },
      ],
    },
    {
      title: 'Write 2 into a reused slot',
      tag: 'Write',
      body: ['2 goes into slot 0, the spot that 4 used to hold. `tail` moves on to slot 1. The items in order are now 1, 8, 6, 2.'],
      lines: [3, 4, 5],
      scene: [buf([2, null, 1, 8, 6], 2, 1, { hot: [0] })],
      panel: [
        { label: 'head', sub: 'next read', value: 2 },
        { label: 'tail', sub: 'next write', value: 1, hot: true },
        { label: 'count', sub: 'of 5', value: 4 },
      ],
    },
    {
      title: 'Write 9: now full',
      tag: 'Full',
      body: [
        '9 fills slot 1 and `tail` moves to 2, the same slot as `head`. Every slot is in use.',
        'But `head` = `tail` was also true when the buffer was **empty**. Positions alone cannot tell the two apart, so we keep `count`: 5 means full, 0 means empty. Another write now has to wait or overwrite the oldest item.',
      ],
      lines: [2, 3, 4, 5],
      scene: [buf([2, 9, 1, 8, 6], 2, 2, { hot: [1], tones: { 0: 'blush', 2: 'blush', 3: 'blush', 4: 'blush' } }), note('head = tail and count = 5: full', 'dark')],
      panel: [
        { label: 'head', sub: 'next read', value: 2 },
        { label: 'tail', sub: 'next write', value: 2 },
        { label: 'count', sub: 'full', value: 5, hot: true },
      ],
    },
    {
      title: 'Read 1, making room',
      tag: 'Read',
      body: ['A read returns 1, the oldest value, from slot 2. `head` moves to 3 and `count` drops to 4, so the next write can go into slot 2.'],
      lines: [8, 9, 10, 11],
      scene: [buf([2, 9, null, 8, 6], 3, 2), out(1), outTag('read 1')],
      panel: [
        { label: 'x', sub: 'read', value: 1, hot: true },
        { label: 'head', sub: 'next read', value: 3 },
        { label: 'count', sub: 'of 5', value: 4 },
      ],
    },
    {
      title: 'Fixed memory, O(1) ops',
      tag: 'Result',
      body: [
        'Reads and writes are **O(1)** and nothing ever shifts. The buffer uses exactly `cap` slots, forever, which is why it is used for audio streams, logs and network packets.',
        'Read order from `head`: 8, 6, 2, 9. The ring keeps arrival order even though the values sit out of order in the array.',
      ],
      lines: [4, 9],
      scene: [buf([2, 9, null, 8, 6], 3, 2, { tones: { 0: 'blush', 1: 'blush', 3: 'blush', 4: 'blush' }, labels: ['3rd', '4th', '', '1st', '2nd'] })],
      panel: [
        { label: 'read / write', sub: 'time', value: 'O(1)' },
        { label: 'space', sub: 'fixed', value: 'cap' },
      ],
    },
  ],
}
