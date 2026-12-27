// Collision handling: the same five keys stored two ways, with chaining and with linear probing.
// Toy hash: sum of letter positions (a=1 … z=26) mod 7.
//   cat 24 → 3, dog 26 → 5, fox 45 → 3, bee 12 → 5, hen 27 → 6
const SLOTS = ['0', '1', '2', '3', '4', '5', '6']
const chain = (chains, extra = {}) => ({ type: 'buckets', id: 'ch', title: 'chaining', buckets: chains, slotText: SLOTS, ...extra })
const probe = (cells, extra = {}) => ({
  type: 'array', id: 'lp', at: [0, 220], title: 'probing', cell: 40, gap: 10,
  cells: cells.map((c) => (c === '' ? { v: '', tone: 'ghost' } : c)), ...extra,
})
const A = (v) => ({ v, tone: 'accent' })
const ALL = [[], [], [], ['cat', 'fox'], [], ['dog', 'bee'], ['hen']]
const FINAL_LP = ['hen', '', '', 'cat', 'fox', 'dog', 'bee']

export default {
  panelTitle: 'Collisions',
  code: [
    '// chaining',
    'put(key):',
    '    append key to the chain at table[hash(key)]',
    'get(key):',
    '    walk the chain at table[hash(key)], comparing keys',
    '// linear probing',
    'put(key):',
    '    i ← hash(key)',
    '    while table[i] is taken:',
    '        i ← (i + 1) mod 7',
    '    table[i] ← key',
    'get(key): probe the same way until key or empty slot',
  ],
  steps: [
    {
      title: 'Two keys, one slot',
      tag: 'Concept',
      body: [
        'We keep the toy hash from before: add letter positions, take the remainder mod 7. "cat" is 24 → slot **3**. "fox" is 6 + 15 + 24 = 45, and 45 mod 7 is also **3**.',
        'Two different keys asking for the same slot is a **collision**. With only 7 slots and endless possible words, collisions are certain, so a hash table needs a plan for them.',
      ],
      picture: 'Two guests whose tickets both say seat 3.',
      lines: [8],
      scene: [chain([[], [], [], [A('cat')], [], [], []], { hot: [3] }), { type: 'tag', id: 'fox', at: [130, 95], z: 16, text: 'fox → 3', tone: 'accent', dx: 70, dy: -40 }],
      panel: [
        { label: 'cat', sub: '24 mod 7', value: 3 },
        { label: 'fox', sub: '45 mod 7', value: 3, hot: true },
      ],
    },
    {
      title: 'Chaining: share the slot',
      tag: 'Chaining',
      body: [
        'Plan one, **chaining**: every slot holds a small list. A key that hashes to slot 3 is simply added to the end of slot 3\'s list.',
        'So "fox" hangs below "cat". Nobody has to move.',
      ],
      lines: [2, 3],
      scene: [chain([[], [], [], ['cat', A('fox')], [], [], []], { hot: [3] })],
      panel: [
        { label: 'fox', sub: 'slot 3, position 2', value: 3, hot: true },
        { label: 'longest', sub: 'chain length', value: 2 },
      ],
    },
    {
      title: 'Chaining three more keys',
      tag: 'Chaining',
      body: [
        '"dog" is 26 → slot 5. "bee" is 2 + 5 + 5 = 12 → also slot 5, so it joins dog\'s chain. "hen" is 8 + 5 + 14 = 27 → slot 6, on its own.',
        'Five keys now sit in three slots. Chains only grow where collisions happen.',
      ],
      lines: [2, 3],
      scene: [chain([[], [], [], ['cat', 'fox'], [], ['dog', A('bee')], [A('hen')]], { hot: [5, 6] })],
      panel: [
        { label: 'bee', sub: '12 mod 7', value: 5, hot: true },
        { label: 'hen', sub: '27 mod 7', value: 6, hot: true },
        { label: 'stored', sub: 'keys', value: 5 },
      ],
    },
    {
      title: 'Chaining lookup',
      tag: 'Chaining',
      body: [
        'To find "bee", hash it to slot 5, then walk the chain: "dog" is not it, "bee" is. Two comparisons.',
        'A lookup costs one hash plus the **length of one chain**. Short chains mean fast lookups.',
      ],
      lines: [4, 5],
      scene: [chain([[], [], [], ['cat', 'fox'], [], [{ v: 'dog', tone: 'blush' }, { v: 'bee', tone: 'mint' }], ['hen']], { hot: [5] })],
      panel: [
        { label: 'slot', sub: 'hash("bee")', value: 5 },
        { label: 'compares', sub: 'dog, then bee', value: 2, hot: true },
      ],
    },
    {
      title: 'Probing: try the next slot',
      tag: 'Probing',
      body: [
        'Plan two, **linear probing**: one key per slot, no lists. If the home slot is taken, step right to the next one, wrapping from 6 back to 0.',
        'Insert in the same order. "cat" lands in 3, "dog" in 5. "fox" wants 3, finds it full, and settles in **4**.',
      ],
      lines: [7, 8, 9, 10, 11],
      scene: [probe(['', '', '', 'cat', A('fox'), 'dog', ''], { tones: { 3: 'blush' }, pointers: [{ i: 3, label: 'home' }, { i: 4, label: 'fox', tone: 'accent' }] })],
      panel: [
        { label: 'home', sub: 'hash("fox")', value: 3 },
        { label: 'placed', sub: 'after 1 step', value: 4, hot: true },
      ],
    },
    {
      title: 'Probing pushes others along',
      tag: 'Probing',
      body: [
        '"bee" wants slot 5, but dog is there, so it moves on to **6**.',
        'Notice the knock-on effect: fox took slot 4, which nobody owned. Keys that probe start filling other keys\' home slots.',
      ],
      lines: [9, 10, 11],
      scene: [probe(['', '', '', 'cat', 'fox', 'dog', A('bee')], { tones: { 5: 'blush' }, pointers: [{ i: 5, label: 'home' }, { i: 6, label: 'bee', tone: 'accent' }] })],
      panel: [
        { label: 'home', sub: 'hash("bee")', value: 5 },
        { label: 'placed', sub: 'after 1 step', value: 6, hot: true },
      ],
    },
    {
      title: 'Wrapping around',
      tag: 'Probing',
      body: [
        '"hen" hashes to 6, which bee now holds. The next slot after 6 is (6 + 1) mod 7 = **0**, so hen wraps to the front.',
        'Slots 3 to 6, plus 0 after the wrap, now form one solid run. Such a run is a **cluster**, and any key that lands inside it has to walk to its end.',
      ],
      lines: [9, 10, 11],
      scene: [probe(FINAL_LP.map((v, i) => (i === 0 ? A('hen') : v)), { tones: { 6: 'blush' }, range: { from: 3, to: 6, label: 'cluster' }, pointers: [{ i: 6, label: 'home' }, { i: 0, label: 'hen', tone: 'accent' }] })],
      panel: [
        { label: 'home', sub: 'hash("hen")', value: 6 },
        { label: 'placed', sub: '(6 + 1) mod 7', value: 0, hot: true },
      ],
    },
    {
      title: 'Probing lookup',
      tag: 'Probing',
      body: [
        'To find "hen", start at its home slot 6: bee, not it. Step to 0: hen, found. Two slots checked.',
        'A search for a missing key keeps going until it reaches an **empty slot**. That is why a deleted key cannot simply be erased: it is replaced by a "deleted" marker so later searches don\'t stop early.',
      ],
      lines: [12],
      scene: [probe(FINAL_LP.map((v, i) => (i === 0 ? { v, tone: 'mint' } : i === 6 ? { v, tone: 'blush' } : v)), { pointers: [{ i: 6, label: 'start' }, { i: 0, label: 'found', tone: 'accent' }] })],
      panel: [
        { label: 'checked', sub: 'slots 6, 0', value: 2, hot: true },
      ],
    },
    {
      title: 'Both ways, side by side',
      tag: 'Result',
      body: [
        'Same five keys, two layouts. Chaining keeps each key near its home slot but needs extra list nodes. Probing stores everything in the array itself, but clusters build up as the table fills.',
        'Either way, put and get are **O(1) on average** while the table stays roughly half empty, and O(n) in the worst case when everything collides.',
      ],
      lines: [3, 9],
      scene: [chain(ALL), probe(FINAL_LP)],
      panel: [
        { label: 'average', sub: 'put / get', value: 'O(1)', hot: true },
        { label: 'worst', sub: 'all in one spot', value: 'O(n)' },
      ],
    },
  ],
}
