// Hash tables: a toy hash (sum of letter positions mod 7) turns a key straight into a slot index.
const pos = (ch) => ch.charCodeAt(0) - 96
const word = (w, hot = true) => ({
  type: 'array', id: 'w', at: [-40, -190], title: 'key', cells: [...w].map((c) => ({ v: c, tone: hot ? 'blush' : 'stone' })),
  labels: [...w].map(pos), base: false,
})
const table = (chains, extra = {}) => ({ type: 'buckets', id: 't', title: 'table', buckets: chains, slotText: ['0', '1', '2', '3', '4', '5', '6'], ...extra })
const E = [[], [], [], [], [], [], []]
const put = (base, i, key, tone) => base.map((c, k) => (k === i ? [...c, tone ? { v: key, tone } : key] : c))

const s1 = put(E, 3, 'cat')
const s2 = put(s1, 1, 'owl')
const s3 = put(put(s2, 0, 'ant'), 5, 'dog')

export default {
  panelTitle: 'Hash table',
  code: [
    'hash(key):',
    '    s ← sum of letter positions   // a=1 … z=26',
    '    return s mod 7',
    'put(key, value):',
    '    i ← hash(key)',
    '    table[i] ← (key, value)',
    'get(key):',
    '    i ← hash(key)',
    '    if table[i] holds key: return its value',
    '    return not found',
  ],
  steps: [
    {
      title: 'Seven empty slots',
      tag: 'Concept',
      body: [
        'A **hash table** is an array plus a rule that turns any key into an index. We want to store animals and their leg counts, looked up by name.',
        'Our table has 7 slots, numbered 0 to 6. Nothing is stored yet.',
      ],
      picture: 'A coat check: your ticket number says exactly which hook your coat hangs on.',
      lines: [4],
      scene: [table(E)],
      panel: [
        { label: 'slots', sub: 'table size m', value: 7 },
        { label: 'stored', sub: 'keys so far', value: 0 },
      ],
    },
    {
      title: 'Hash the key "cat"',
      tag: 'Hash',
      body: [
        'Our toy **hash function** adds up letter positions (a = 1, b = 2, …, z = 26) and keeps the remainder after dividing by 7.',
        'For "cat": 3 + 1 + 20 = 24, and 24 mod 7 = **3**. So "cat" belongs in slot 3. Same key, same answer, every time.',
      ],
      lines: [1, 2, 3],
      scene: [word('cat'), table(E, { hot: [3] })],
      panel: [
        { label: 'sum', sub: 'c + a + t', value: 24 },
        { label: 'hash', sub: '24 mod 7', value: 3, hot: true },
      ],
    },
    {
      title: 'put("cat", 4)',
      tag: 'Put',
      body: [
        'To store a pair we hash the key and drop the pair straight into that slot. No scanning, no shifting.',
        'Slot 3 now holds "cat" with the value 4.',
      ],
      lines: [4, 5, 6],
      scene: [word('cat', false), table(put(E, 3, 'cat', 'accent'), { hot: [3] })],
      panel: [
        { label: 'cat', sub: 'slot 3', value: 4, hot: true },
        { label: 'stored', sub: 'keys so far', value: 1 },
      ],
    },
    {
      title: 'put("owl", 2)',
      tag: 'Put',
      body: [
        '"owl" is 15 + 23 + 12 = 50, and 50 mod 7 = **1**. Into slot 1 it goes.',
        'Keys end up scattered across the table in no particular order. That is fine: we never search, we always recompute.',
      ],
      lines: [5, 6],
      scene: [word('owl'), table(put(s1, 1, 'owl', 'accent'), { hot: [1] })],
      panel: [
        { label: 'sum', sub: 'o + w + l', value: 50 },
        { label: 'hash', sub: '50 mod 7', value: 1, hot: true },
        { label: 'stored', sub: 'keys so far', value: 2 },
      ],
    },
    {
      title: 'Two more puts',
      tag: 'Put',
      body: [
        '"ant" is 1 + 14 + 20 = 35, and 35 mod 7 = **0**. "dog" is 4 + 15 + 7 = 26, and 26 mod 7 = **5**.',
        'Four keys stored, each in its own slot, each placed with one small calculation.',
      ],
      lines: [5, 6],
      scene: [table(put(put(s2, 0, 'ant', 'accent'), 5, 'dog', 'accent'), { hot: [0, 5] })],
      panel: [
        { label: 'ant', sub: '35 mod 7 = 0', value: 6 },
        { label: 'dog', sub: '26 mod 7 = 5', value: 4 },
        { label: 'stored', sub: 'keys so far', value: 4, hot: true },
      ],
    },
    {
      title: 'get("dog")',
      tag: 'Get',
      body: [
        'Looking up works the same way. Hash "dog" again: 26 mod 7 = 5. Go straight to slot 5.',
        'The key stored there is "dog", so we return its value, 4. We touched exactly **one** slot.',
      ],
      lines: [7, 8, 9],
      scene: [word('dog'), table(s3.map((c, k) => (k === 5 ? [{ v: 'dog', tone: 'mint' }] : c)), { hot: [5] })],
      panel: [
        { label: 'hash', sub: '26 mod 7', value: 5 },
        { label: 'result', sub: 'legs of dog', value: 4, hot: true },
      ],
    },
    {
      title: 'get("emu"): not there',
      tag: 'Get',
      body: [
        '"emu" is 5 + 13 + 21 = 39, and 39 mod 7 = **4**. Slot 4 is empty.',
        'If emu were stored, it would have to be in slot 4. Since slot 4 is empty, we know right away that it is not in the table, without looking at any other slot.',
      ],
      lines: [8, 9, 10],
      scene: [word('emu'), table(s3, { hot: [4] })],
      panel: [
        { label: 'sum', sub: 'e + m + u', value: 39 },
        { label: 'hash', sub: '39 mod 7', value: 4 },
        { label: 'result', sub: 'slot 4 empty', value: 'none', hot: true },
      ],
    },
    {
      title: 'O(1) on average',
      tag: 'Result',
      body: [
        'Put and get each cost one hash plus one slot visit: **O(1)** on average, no matter how many keys are stored. Space is O(m) for the slots.',
        'One catch: "fox" is 6 + 15 + 24 = 45, and 45 mod 7 = 3, the slot "cat" already uses. Two keys sharing a slot is a **collision**, and the next lesson is about handling it.',
      ],
      lines: [3],
      scene: [word('fox'), table(s3, { hot: [3], tones: { 3: 'accent' } }), { type: 'tag', id: 'clash', at: [130, 95], z: 16, text: 'fox → 3 ?', tone: 'accent', dx: 50, dy: -50 }],
      panel: [
        { label: 'put / get', sub: 'average', value: 'O(1)', hot: true },
        { label: 'fox', sub: '45 mod 7', value: 3 },
      ],
    },
  ],
}
