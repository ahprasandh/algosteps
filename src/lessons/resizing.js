// Resizing: a 4-slot chained table passes its load-factor limit, doubles to 8 slots, and rehashes.
// Toy hash: s = sum of letter positions (a=1 … z=26); slot = s mod m.
//   cat 24 → 0 (m=4) → 0 (m=8)    fox 45 → 1 → 5    eel 22 → 2 → 6    bee 12 → 0 → 4    dog 26 → 2 (m=8)
const S4 = ['0', '1', '2', '3']
const S8 = ['0', '1', '2', '3', '4', '5', '6', '7']
const A = (v) => ({ v, tone: 'accent' })
const D = (v) => ({ v, tone: 'dim' })
// Titles sit past the last slot (a slot-0 chain would cover a title on the left).
const old = (chains, extra = {}) => [
  { type: 'buckets', id: 'old', buckets: chains, slotText: S4, ...extra },
  { type: 'text', id: 'oldT', at: [169, 118], text: 'old, 4 slots', anchor: 'start' },
]
const neu = (chains, extra = {}) => [
  { type: 'buckets', id: 'new', at: [0, 210], buckets: chains, slotText: S8, ...extra },
  { type: 'text', id: 'newT', at: [342, 428], text: 'new, 8 slots', anchor: 'start' },
]
const E8 = [[], [], [], [], [], [], [], []]

export default {
  panelTitle: 'Load factor',
  code: [
    'put(key):',
    '    add key to the chain at table[hash(key) mod m]',
    '    n ← n + 1',
    '    if n / m > 0.75: resize()',
    'resize():',
    '    new ← empty table with 2 × m slots',
    '    for each key in old table:',
    '        add key to new[hash(key) mod 2m]',
    '    table ← new, m ← 2 × m',
  ],
  steps: [
    {
      title: 'How full is the table?',
      tag: 'Concept',
      body: [
        'The **load factor** is n / m: keys stored divided by slots. Our chained table has m = 4 slots and holds "cat" and "fox", so the load factor is 2 / 4 = 0.5.',
        'Same toy hash as before (sum of letter positions), but now we take the remainder mod 4. cat is 24 → slot 0, fox is 45 → slot 1.',
      ],
      picture: 'A car park: once it is nearly full, every new car circles longer looking for a space.',
      lines: [1, 2, 3],
      scene: [...old([['cat'], ['fox'], [], []])],
      panel: [
        { label: 'n', sub: 'keys', value: 2 },
        { label: 'm', sub: 'slots', value: 4 },
        { label: 'n / m', sub: 'load factor', value: 0.5, hot: true },
      ],
    },
    {
      title: 'Up to the limit',
      tag: 'Put',
      body: [
        '"eel" is 5 + 5 + 12 = 22, and 22 mod 4 = **2**. Now n / m = 3 / 4 = 0.75.',
        'Our rule: keep the load factor at **0.75 or below**. We are exactly at the limit, so no action yet.',
      ],
      lines: [2, 3, 4],
      scene: [...old([['cat'], ['fox'], [A('eel')], []], { hot: [2] })],
      panel: [
        { label: 'n', sub: 'keys', value: 3 },
        { label: 'n / m', sub: 'load factor', value: 0.75, hot: true },
      ],
    },
    {
      title: 'Over the limit',
      tag: 'Trigger',
      body: [
        '"bee" is 2 + 5 + 5 = 12, and 12 mod 4 = **0**, so it chains behind cat. The load factor jumps to 4 / 4 = 1.0, which is above 0.75.',
        'Chains are starting to form. If we kept adding, lookups would slow down, so it is time to **resize**.',
      ],
      lines: [2, 3, 4],
      scene: [...old([['cat', A('bee')], ['fox'], ['eel'], []], { hot: [0] })],
      panel: [
        { label: 'n', sub: 'keys', value: 4 },
        { label: 'n / m', sub: 'load factor', value: '1.0', hot: true },
        { label: 'limit', sub: 'max allowed', value: 0.75 },
      ],
    },
    {
      title: 'Double the slots',
      tag: 'Resize',
      body: [
        'Allocate a new, empty table with **twice as many** slots: m = 8.',
        'We cannot just copy the old slots across. Each key\'s position was "sum mod 4", and with 8 slots the rule becomes "sum mod 8", so positions change.',
      ],
      lines: [5, 6],
      scene: [...old([['cat', 'bee'], ['fox'], ['eel'], []]), ...neu(E8)],
      panel: [
        { label: 'old m', sub: 'slots', value: 4 },
        { label: 'new m', sub: 'slots', value: 8, hot: true },
      ],
    },
    {
      title: 'Rehash cat and bee',
      tag: 'Rehash',
      body: [
        'Every key is hashed again with the new size. cat: 24 mod 8 = **0**, the same slot as before. bee: 12 mod 8 = **4**, so it leaves cat\'s chain.',
        'The two keys that collided in the small table are now apart.',
      ],
      lines: [7, 8],
      scene: [...old([[D('cat'), D('bee')], ['fox'], ['eel'], []]), ...neu([[A('cat')], [], [], [], [A('bee')], [], [], []], { hot: [0, 4] })],
      panel: [
        { label: 'cat', sub: '24 mod 8', value: 0 },
        { label: 'bee', sub: '12 mod 8', value: 4, hot: true },
      ],
    },
    {
      title: 'Rehash fox and eel',
      tag: 'Rehash',
      body: [
        'fox: 45 mod 8 = **5** (it was in slot 1). eel: 22 mod 8 = **6** (it was in slot 2).',
        'All four keys have been visited once. Three of the four ended up in a different slot.',
      ],
      lines: [7, 8],
      scene: [...old([[D('cat'), D('bee')], [D('fox')], [D('eel')], []]), ...neu([['cat'], [], [], [], ['bee'], [A('fox')], [A('eel')], []], { hot: [5, 6] })],
      panel: [
        { label: 'fox', sub: '45 mod 8', value: 5 },
        { label: 'eel', sub: '22 mod 8', value: 6, hot: true },
      ],
    },
    {
      title: 'Swap in the new table',
      tag: 'Resize',
      body: [
        'The old table is thrown away. The load factor is back down to 4 / 8 = **0.5**, with every chain of length one.',
        'Life continues: "dog" is 26, and 26 mod 8 = **2**. Load factor 5 / 8 = 0.625, still under the limit.',
      ],
      lines: [9, 1, 2],
      scene: [...neu([['cat'], [], [A('dog')], [], ['bee'], ['fox'], ['eel'], []], { hot: [2] })],
      panel: [
        { label: 'n', sub: 'keys', value: 5 },
        { label: 'm', sub: 'slots', value: 8 },
        { label: 'n / m', sub: 'load factor', value: 0.625, hot: true },
      ],
    },
    {
      title: 'Rare, so cheap on average',
      tag: 'Result',
      body: [
        'A resize touches every key, so that one put costs **O(n)**. But each resize doubles the room, so the next one waits until the bigger table fills up too. With 8 slots the next resize comes at the 7th key, with 16 slots at the 13th, so they get further and further apart.',
        'Spread over all those puts, the extra work is a small constant each: put stays **O(1) amortized**, and the table never gets crowded enough to slow lookups.',
      ],
      lines: [4, 6],
      scene: [...neu([['cat'], [], ['dog'], [], ['bee'], ['fox'], ['eel'], []])],
      panel: [
        { label: 'resize', sub: 'one-off', value: 'O(n)' },
        { label: 'put', sub: 'amortized', value: 'O(1)', hot: true },
      ],
    },
  ],
}
