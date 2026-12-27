// Bit tricks: x & (x − 1), x & −x, power-of-two test, popcount, and XOR to find the single number.

const bitsRow = (id, y, title, n, { width = 8, hot = [], tones = {}, oneTone = 'blush', labels = true, x0 = 0 } = {}) => {
  const pos = Array.from({ length: width }, (_, k) => width - 1 - k)
  const cells = pos.map((p) => ((n >> p) & 1 ? { v: 1, h: 20, tone: oneTone } : { v: 0, h: 8 }))
  const at = (p) => width - 1 - p
  hot.forEach((p) => { cells[at(p)] = { ...cells[at(p)], tone: 'accent' } })
  Object.entries(tones).forEach(([p, t]) => { cells[at(+p)] = { ...cells[at(+p)], tone: t } })
  return { type: 'array', id, at: [x0, y], title, cells, labels: pos, index: labels }
}
const X = (title, n, o) => bitsRow('x', 0, title, n, o)
const Y = (title, n, o) => bitsRow('y', 110, title, n, { labels: false, ...o })
const R = (title, n, o) => bitsRow('r', 220, title, n, { labels: false, ...o })
const b = (n, w = 8) => (n & (2 ** w - 1)).toString(2).padStart(w, '0')

const NUMS = [4, 1, 2, 1, 2]
const nums = (seen, x, tones) => ({
  type: 'array', id: 'n', at: [0, 0], title: 'nums', cells: NUMS,
  range: seen ? { from: 0, to: seen - 1, label: 'xored' } : undefined,
  hot: x === undefined ? [] : [x],
  tones,
})
const acc = (n, o) => bitsRow('acc', 150, 'acc', n, { width: 4, x0: 20, ...o })

export default {
  panelTitle: 'Bit tricks',
  code: [
    'x & (x − 1)          // drop the lowest 1',
    'x & −x               // keep only the lowest 1',
    'isPow2(x): return x > 0 and x & (x − 1) = 0',
    'popcount(x):',
    '    c ← 0',
    '    while x ≠ 0: x ← x & (x − 1); c ← c + 1',
    '    return c',
    'single(nums):',
    '    acc ← 0',
    '    for v in nums: acc ← acc ^ v',
    '    return acc',
  ],
  steps: [
    {
      title: 'What subtracting 1 does',
      tag: 'Concept',
      body: [
        'Take x = 12, which is 00001100. Subtracting 1 gives 11 = 00001011.',
        'Look at what changed: the **lowest 1** turned into 0, and every 0 below it turned into 1. Nothing above it moved. Most tricks here build on that.',
      ],
      picture: 'A car odometer rolling back from 1200 to 1199: the last non-zero digit drops and everything after it flips to the max.',
      lines: [1],
      scene: [X('x', 12, { hot: [2] }), Y('x − 1', 11, { tones: { 2: 'accent', 1: 'accent', 0: 'accent' } })],
      panel: [
        { label: 'x', sub: b(12), value: 12 },
        { label: 'x − 1', sub: b(11), value: 11, hot: true },
      ],
    },
    {
      title: 'x & (x − 1) drops one bit',
      tag: 'AND',
      body: [
        'AND the two together. Above the lowest 1 they agree, so those bits survive. From the lowest 1 down they always disagree, so they become 0.',
        '12 & 11 = 00001000 = 8. Exactly one bit, the lowest 1, has been **removed**.',
      ],
      lines: [1],
      scene: [X('x', 12), Y('x − 1', 11), R('x & (x−1)', 8, { tones: { 3: 'mint', 2: 'accent' } })],
      panel: [
        { label: 'x', sub: b(12), value: 12 },
        { label: 'x & (x − 1)', sub: b(8), value: 8, hot: true },
      ],
    },
    {
      title: 'Count 1s by dropping them',
      tag: 'Popcount',
      body: [
        'Repeat the trick until x is 0. With x = 8: 8 & 7 = 0. That was the second round, so 12 has **two** 1 bits.',
        'The loop runs once per 1 bit, not once per bit position, so sparse numbers are counted fast.',
      ],
      lines: [4, 5, 6, 7],
      scene: [X('x', 8, { hot: [3] }), Y('x − 1', 7), R('x & (x−1)', 0, { tones: { 3: 'accent' } })],
      panel: [
        { label: 'round 1', sub: '12 & 11', value: 8 },
        { label: 'round 2', sub: '8 & 7', value: 0 },
        { label: 'c', sub: '1 bits in 12', value: 2, hot: true },
      ],
    },
    {
      title: 'Power of two test',
      tag: 'Test',
      body: [
        'A power of two has exactly **one** 1 bit. Dropping it must leave 0. So x is a power of two when x > 0 and x & (x − 1) = 0.',
        'x = 16: 00010000 & 00001111 = 0, yes. x = 12 gave 8 in step 2, so 12 is not.',
      ],
      lines: [3],
      scene: [X('x', 16, { tones: { 4: 'mint' } }), Y('x − 1', 15), R('x & (x−1)', 0, { tones: { 7: 'mint', 6: 'mint', 5: 'mint', 4: 'mint', 3: 'mint', 2: 'mint', 1: 'mint', 0: 'mint' } })],
      panel: [
        { label: '16 & 15', sub: 'one 1 bit', value: 0, hot: true },
        { label: '12 & 11', sub: 'two 1 bits', value: 8 },
        { label: 'isPow2(16)', sub: 'result', value: 'yes' },
      ],
    },
    {
      title: 'Keep only the lowest 1',
      tag: 'Lowest bit',
      body: [
        'In two’s complement, **−x** is "flip every bit, then add 1". For x = 12 that is 11110100: the lowest 1 stays put, everything above it is flipped.',
        'So x & −x keeps just that one bit: 12 & −12 = 00000100 = **4**.',
      ],
      lines: [2],
      scene: [X('x', 12, { hot: [2] }), Y('−x', -12 & 255, { hot: [2] }), R('x & −x', 4, { tones: { 2: 'mint' } })],
      panel: [
        { label: '−x', sub: 'flip, add 1', value: b(-12) },
        { label: 'x & −x', sub: b(4), value: 4, hot: true },
      ],
    },
    {
      title: 'XOR cancels pairs',
      tag: 'XOR',
      body: [
        'New puzzle: in 4 1 2 1 2, every value appears twice except one. Find it with O(1) memory.',
        'XOR has three handy rules: **a ^ a = 0**, a ^ 0 = a, and order does not matter. XOR everything and the pairs cancel out.',
      ],
      lines: [8, 9],
      scene: [nums(0), acc(0)],
      panel: [
        { label: 'acc', sub: 'start', value: 0, hot: true },
        { label: 'a ^ a', sub: 'any a', value: 0 },
      ],
    },
    {
      title: 'Fold values into acc',
      tag: 'Step',
      body: [
        'XOR in 4, then 1, then 2: acc goes 0100 → 0101 → 0111, which is 7.',
        'Right now acc holds a mix of 4, 1 and 2. The repeats have not arrived yet.',
      ],
      lines: [10],
      scene: [nums(3, 2), acc(7, { hot: [1] })],
      panel: [
        { label: 'acc', sub: '4 ^ 1 ^ 2', value: 7, hot: true },
        { label: 'next', sub: 'index 3', value: 1 },
      ],
    },
    {
      title: 'Only the single one is left',
      tag: 'Result',
      body: [
        'The second 1 cancels the first (0111 → 0110), and the second 2 cancels the first (0110 → 0100). acc = **4**, the value with no partner.',
        'One pass and one variable: **O(n)** time, **O(1)** space. Every trick in this lesson costs O(1) per operation.',
      ],
      lines: [10, 11],
      scene: [nums(5, undefined, { 0: 'mint' }), acc(4, { tones: { 2: 'mint' } })],
      panel: [
        { label: 'acc', sub: 'single number', value: 4, hot: true },
        { label: 'time', sub: 'one pass', value: 'O(n)' },
        { label: 'space', sub: 'one variable', value: 'O(1)' },
      ],
    },
  ],
}
