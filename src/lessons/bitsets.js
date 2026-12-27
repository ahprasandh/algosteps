// Bitsets: sets of small integers 0..7 packed into one byte; set algebra becomes bitwise logic.

const POS = [7, 6, 5, 4, 3, 2, 1, 0]
const row = (id, y, title, n, { oneTone = 'blush', hot = [], tones = {}, labels = false } = {}) => {
  const cells = POS.map((p) => ((n >> p) & 1 ? { v: 1, h: 20, tone: oneTone } : { v: 0, h: 8 }))
  hot.forEach((p) => { cells[7 - p] = { ...cells[7 - p], tone: 'accent' } })
  Object.entries(tones).forEach(([p, t]) => { cells[7 - +p] = { ...cells[7 - +p], tone: t } })
  return { type: 'array', id, at: [0, y], title, cells, labels: POS, index: labels }
}
const A = 90 // {1, 3, 4, 6}
const B = 104 // {3, 5, 6}
const RA = (o) => row('a', 0, 'A', A, { labels: true, ...o })
const RB = (o) => row('b', 110, 'B', B, { oneTone: 'dark', ...o })
const RR = (title, n, o) => row('r', 220, title, n, { oneTone: 'mint', ...o })
const b = (n) => n.toString(2).padStart(8, '0')
const set = (n) => '{' + POS.slice().reverse().filter((p) => (n >> p) & 1).join(',') + '}'

export default {
  panelTitle: 'Bitset',
  code: [
    'A ← 0b01011010               // {1, 3, 4, 6}',
    'contains(S, k): return S & (1 << k) ≠ 0',
    'add(S, k):      S ← S | (1 << k)',
    'remove(S, k):   S ← S & ~(1 << k)',
    'union:          A | B',
    'intersection:   A & B',
    'difference:     A & ~B',
    'symmetric diff: A ^ B',
  ],
  steps: [
    {
      title: 'One bit per possible member',
      tag: 'Concept',
      body: [
        'When the items are small integers, a set can be a single number. Bit k is 1 if k is in the set, 0 if not.',
        'A = {1, 3, 4, 6} sets bits 1, 3, 4 and 6: 01011010, the number 90. That is a **bitset**: eight yes/no answers in one byte.',
      ],
      picture: 'A class register with one checkbox per student number, ticked if they are present.',
      lines: [1],
      scene: [RA()],
      panel: [
        { label: 'A', sub: b(A), value: set(A), hot: true },
        { label: 'as number', sub: '2 + 8 + 16 + 64', value: 90 },
      ],
    },
    {
      title: 'Is 4 in the set?',
      tag: 'Contains',
      body: [
        'To check membership, AND with a mask that has only bit 4 set. A & 00010000 = 00010000, which is not zero, so **4 ∈ A**.',
        'Checking 5 would give 0, so 5 is not in A. Adding or removing a member is just as quick, with OR and AND-NOT.',
      ],
      lines: [2, 3, 4],
      scene: [RA({ hot: [4] }), row('b', 110, '1 << 4', 16, { oneTone: 'dark' }), RR('A & mask', 16)],
      panel: [
        { label: 'A & (1 << 4)', sub: b(16), value: 16, hot: true },
        { label: '4 ∈ A', sub: 'result ≠ 0', value: 'yes' },
      ],
    },
    {
      title: 'A second set',
      tag: 'Concept',
      body: [
        'Now add B = {3, 5, 6}, which is 01101000 = 104. Line the two words up, bit k above bit k.',
        'Each column answers "is k in A? is k in B?". Columns 3 and 6 are yes for both.',
      ],
      lines: [1],
      scene: [RA({ tones: { 3: 'accent', 6: 'accent' } }), RB({ tones: { 3: 'accent', 6: 'accent' } })],
      panel: [
        { label: 'A', sub: b(A), value: set(A) },
        { label: 'B', sub: b(B), value: set(B), hot: true },
      ],
    },
    {
      title: 'Union is OR',
      tag: 'Union',
      body: [
        'k is in A ∪ B if it is in A **or** in B. That is exactly what bitwise OR does, for all eight columns at once.',
        'A | B = 01111010 = {1, 3, 4, 5, 6}.',
      ],
      lines: [5],
      scene: [RA(), RB(), RR('A | B', A | B)],
      panel: [
        { label: 'A | B', sub: b(A | B), value: set(A | B), hot: true },
        { label: 'size', sub: 'members', value: 5 },
      ],
    },
    {
      title: 'Intersection is AND',
      tag: 'Intersect',
      body: [
        'k is in A ∩ B only if it is in both. Bitwise **AND** keeps a 1 only where both rows have one.',
        'A & B = 01001000 = {3, 6}.',
      ],
      lines: [6],
      scene: [RA(), RB(), RR('A & B', A & B)],
      panel: [
        { label: 'A & B', sub: b(A & B), value: set(A & B), hot: true },
        { label: 'size', sub: 'members', value: 2 },
      ],
    },
    {
      title: 'Difference is AND NOT',
      tag: 'Difference',
      body: [
        'A − B means "in A but not in B". Flip B with NOT, then AND: **A & ~B**.',
        'A & ~B = 00010010 = {1, 4}. The shared members 3 and 6 are removed.',
      ],
      lines: [7],
      scene: [RA({ tones: { 3: 'dim', 6: 'dim' } }), RB(), RR('A & ~B', A & ~B & 255)],
      panel: [
        { label: '~B', sub: 'not in B', value: b(~B & 255) },
        { label: 'A & ~B', sub: b(A & ~B & 255), value: set(A & ~B & 255), hot: true },
      ],
    },
    {
      title: 'Symmetric difference is XOR',
      tag: 'XOR',
      body: [
        'Members of exactly one of the two sets: that is **XOR**, 1 where the rows differ.',
        'A ^ B = 00110010 = {1, 4, 5}. Counting the 1 bits of any result (popcount) gives the set size.',
      ],
      lines: [8],
      scene: [RA(), RB(), RR('A ^ B', A ^ B)],
      panel: [
        { label: 'A ^ B', sub: b(A ^ B), value: set(A ^ B), hot: true },
        { label: 'size', sub: 'popcount', value: 3 },
      ],
    },
    {
      title: 'Small and very fast',
      tag: 'Result',
      body: [
        'contains, add and remove are **O(1)**: one mask, one instruction. A 64-bit word holds 64 members, so a set over 0..n−1 needs n / 64 words.',
        'Union, intersection and difference then cost **O(n / 64)**, and the whole set uses n bits instead of a list of numbers.',
      ],
      lines: [2, 5, 6],
      scene: [RA(), RB(), RR('A & B', A & B, { tones: { 3: 'accent', 6: 'accent' } })],
      panel: [
        { label: 'contains', sub: 'add, remove too', value: 'O(1)' },
        { label: 'set ops', sub: 'word by word', value: 'O(n/64)', hot: true },
        { label: 'space', sub: 'one bit each', value: 'n bits' },
      ],
    },
  ],
}
