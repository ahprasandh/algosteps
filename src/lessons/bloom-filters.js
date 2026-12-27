// Bloom filter: 10 bits, two toy hash functions, three words added, three queries.
//   h1(w) = (sum of letter positions) mod 10      h2(w) = (3 × first letter position) mod 10
//   cat → 4, 9    dog → 6, 2    owl → 0, 5    |  fox → 5, 8 (bit 8 is 0)    emu → 9, 5 (false positive)
const pos = (ch) => ch.charCodeAt(0) - 96
const word = (w, tone = 'blush') => ({
  type: 'array', id: 'w', at: [-40, -190], title: 'word', base: false,
  cells: [...w].map((c) => ({ v: c, tone })), labels: [...w].map(pos),
})
const bitsOf = (on) => Array.from({ length: 10 }, (_, i) => (on.includes(i) ? 1 : 0))
const bits = (on, extra = {}) => {
  const cells = bitsOf(on).map((b, i) => ({ v: b, tone: extra.tones?.[i] || (b ? 'dark' : 'stone') }))
  const { tones, ...rest } = extra
  return { type: 'array', id: 'bits', title: 'bits', cell: 36, cells, ...rest }
}
const P = (a, b, tone = 'accent') => [{ i: a, label: 'h1', tone }, { i: b, label: 'h2', tone }]
const AFTER_CAT = [4, 9]
const AFTER_DOG = [4, 9, 6, 2]
const ALL = [0, 2, 4, 5, 6, 9]

export default {
  panelTitle: 'Bloom filter',
  code: [
    '// h1(w) = (sum of letter positions) mod 10',
    '// h2(w) = (3 × first letter position) mod 10',
    'add(w):',
    '    for each hash function h:',
    '        bits[h(w)] ← 1',
    'mightContain(w):',
    '    for each hash function h:',
    '        if bits[h(w)] = 0: return definitely not',
    '    return maybe',
  ],
  steps: [
    {
      title: 'A row of switches',
      tag: 'Concept',
      body: [
        'A **Bloom filter** answers "have I seen this before?" using only a row of bits, never storing the items themselves. Ours has 10 bits, all 0.',
        'It uses k = 2 hash functions. Each one points a word at one bit: h1 sums the letter positions mod 10, h2 takes 3 × the first letter\'s position mod 10.',
      ],
      picture: 'A guest who leaves a fingerprint on two light switches, without signing the guest book.',
      lines: [1, 2],
      scene: [bits([])],
      panel: [
        { label: 'm', sub: 'bits', value: 10 },
        { label: 'k', sub: 'hash functions', value: 2 },
        { label: 'bits on', sub: 'set to 1', value: 0 },
      ],
    },
    {
      title: 'Add "cat"',
      tag: 'Add',
      body: [
        'h1("cat") = (3 + 1 + 20) mod 10 = 24 mod 10 = **4**. h2("cat") = 3 × 3 mod 10 = **9**.',
        'Turn bits 4 and 9 on. That is all adding does.',
      ],
      lines: [3, 4, 5],
      scene: [word('cat'), bits(AFTER_CAT, { tones: { 4: 'accent', 9: 'accent' }, pointers: P(4, 9) })],
      panel: [
        { label: 'h1', sub: '24 mod 10', value: 4 },
        { label: 'h2', sub: '9 mod 10', value: 9 },
        { label: 'bits on', sub: 'set to 1', value: 2, hot: true },
      ],
    },
    {
      title: 'Add "dog"',
      tag: 'Add',
      body: [
        'h1("dog") = 26 mod 10 = **6**. h2("dog") = 3 × 4 = 12, and 12 mod 10 = **2**.',
        'Bits 6 and 2 go on. Bits from different words simply pile up in the same row.',
      ],
      lines: [3, 4, 5],
      scene: [word('dog'), bits(AFTER_DOG, { tones: { 6: 'accent', 2: 'accent' }, pointers: P(6, 2) })],
      panel: [
        { label: 'h1', sub: '26 mod 10', value: 6 },
        { label: 'h2', sub: '12 mod 10', value: 2 },
        { label: 'bits on', sub: 'set to 1', value: 4, hot: true },
      ],
    },
    {
      title: 'Add "owl"',
      tag: 'Add',
      body: [
        'h1("owl") = 50 mod 10 = **0**. h2("owl") = 3 × 15 = 45, and 45 mod 10 = **5**.',
        'Three words added, six bits on. The filter cannot list the words back: it only holds these 10 bits.',
      ],
      lines: [3, 4, 5],
      scene: [word('owl'), bits(ALL, { tones: { 0: 'accent', 5: 'accent' }, pointers: P(0, 5) })],
      panel: [
        { label: 'h1', sub: '50 mod 10', value: 0 },
        { label: 'h2', sub: '45 mod 10', value: 5 },
        { label: 'bits on', sub: 'set to 1', value: 6, hot: true },
      ],
    },
    {
      title: 'Query "cat": maybe',
      tag: 'Query',
      body: [
        'To ask about "cat", compute the same two positions, 4 and 9, and look. Both bits are 1.',
        'The filter answers **maybe**: cat could well be in the set. (Here it really is.)',
      ],
      lines: [6, 7, 9],
      scene: [word('cat'), bits(ALL, { tones: { 4: 'mint', 9: 'mint' }, pointers: P(4, 9, 'dark') })],
      panel: [
        { label: 'bit 4', sub: 'h1("cat")', value: 1 },
        { label: 'bit 9', sub: 'h2("cat")', value: 1 },
        { label: 'answer', sub: 'all bits on', value: 'maybe', hot: true },
      ],
    },
    {
      title: 'Query "fox": definitely not',
      tag: 'Query',
      body: [
        'h1("fox") = 45 mod 10 = 5, which is on. h2("fox") = 3 × 6 = 18, so bit **8**, which is 0.',
        'A single 0 settles it: if fox had been added, bit 8 would have been switched on. Bits are never switched off, so there are **no false negatives**.',
      ],
      lines: [7, 8],
      scene: [word('fox'), bits(ALL, { tones: { 5: 'blush', 8: 'accent' }, pointers: P(5, 8) })],
      panel: [
        { label: 'bit 5', sub: 'h1("fox")', value: 1 },
        { label: 'bit 8', sub: 'h2("fox")', value: 0, hot: true },
        { label: 'answer', sub: 'found a 0', value: 'no' },
      ],
    },
    {
      title: 'Query "emu": a false alarm',
      tag: 'Query',
      body: [
        'h1("emu") = 39 mod 10 = **9**, switched on by cat. h2("emu") = 3 × 5 = 15, so bit **5**, switched on by owl.',
        'Both bits are 1, so the filter says "maybe", yet emu was never added. That is a **false positive**: other words happened to cover both of emu\'s bits.',
      ],
      lines: [7, 9],
      scene: [word('emu'), bits(ALL, { tones: { 9: 'accent', 5: 'accent' }, pointers: [{ i: 9, label: 'h1 (cat)', tone: 'accent' }, { i: 5, label: 'h2 (owl)', tone: 'accent' }] })],
      panel: [
        { label: 'bit 9', sub: 'set by cat', value: 1 },
        { label: 'bit 5', sub: 'set by owl', value: 1 },
        { label: 'answer', sub: 'wrong!', value: 'maybe', hot: true },
      ],
    },
    {
      title: 'Small, fast, slightly fuzzy',
      tag: 'Result',
      body: [
        'Add and query each cost **O(k)**, and the whole filter is m bits no matter how long the words are. With 6 of 10 bits on, a random new word hits two 1s about 0.6 × 0.6 ≈ 36% of the time.',
        'More bits mean fewer false positives. Bits cannot be cleared, since one bit may belong to several words, so a plain Bloom filter supports no delete.',
      ],
      lines: [5, 8],
      scene: [bits(ALL)],
      panel: [
        { label: 'add / query', sub: 'k hashes', value: 'O(k)', hot: true },
        { label: 'space', sub: 'bits', value: 'm' },
        { label: 'false +', sub: '≈ 0.6²', value: '36%' },
      ],
    },
  ],
}
