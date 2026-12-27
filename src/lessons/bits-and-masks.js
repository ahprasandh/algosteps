// Bits & masks: one byte x, a mask row, and the result row for AND / OR / XOR / NOT / shifts.

const POS = [7, 6, 5, 4, 3, 2, 1, 0]
const PLACE = [128, 64, 32, 16, 8, 4, 2, 1]
// 8 cells, most significant bit on the left. 1-bits stand taller.
const cellsOf = (n, oneTone = 'blush') =>
  POS.map((p) => ((n >> p) & 1 ? { v: 1, h: 20, tone: oneTone } : { v: 0, h: 8 }))
const at = (p) => 7 - p // array index of bit position p
const row = (id, y, title, n, { hot = [], oneTone, labels, tones = {} } = {}) => {
  const cells = cellsOf(n, oneTone)
  hot.forEach((p) => { cells[at(p)] = { ...cells[at(p)], tone: 'accent' } })
  Object.entries(tones).forEach(([p, t]) => { cells[at(+p)] = { ...cells[at(+p)], tone: t } })
  return { type: 'array', id, at: [0, y], title, cells, labels: labels || POS, index: labels !== false }
}
const X = (n, o) => row('x', 0, 'x', n, o)
const M = (title, n, o) => row('m', 110, title, n, { oneTone: 'dark', labels: false, ...o })
const R = (title, n, o) => row('r', 220, title, n, { labels: false, ...o })
const b = (n) => n.toString(2).padStart(8, '0')

export default {
  panelTitle: 'Bits',
  code: [
    'x ← 0b01011010              // 90',
    'mask ← 1 << k               // only bit k is 1',
    'isSet ← (x & mask) ≠ 0      // test bit k',
    'x ← x | (1 << k)            // set bit k',
    'x ← x & ~(1 << k)           // clear bit k',
    'x ← x ^ (1 << k)            // flip bit k',
    'x >> 1,  x << 1             // halve, double',
  ],
  steps: [
    {
      title: 'A number is a row of bits',
      tag: 'Concept',
      body: [
        'Computers store integers in **binary**. Each bit is a switch worth a power of two: 1, 2, 4, 8, … from right to left.',
        'x = 90 is 01011010, because 64 + 16 + 8 + 2 = 90. Raised blocks are 1s.',
      ],
      picture: 'A panel of eight light switches, each wired to a bulb of a different wattage.',
      lines: [1],
      scene: [X(90, { labels: PLACE })],
      panel: [
        { label: 'x', sub: 'decimal', value: 90, hot: true },
        { label: 'binary', sub: '8 bits', value: b(90) },
      ],
    },
    {
      title: 'Build a mask',
      tag: 'Mask',
      body: [
        'Now number the bits by position, 0 on the right. To aim at one bit, build a **mask** with a single 1 in that position.',
        '`1 << 3` shifts a 1 three places left: 00001000, which is 8. The mask points at bit 3.',
      ],
      lines: [2],
      scene: [X(90), M('1 << 3', 8, { hot: [3] })],
      panel: [
        { label: 'k', sub: 'target bit', value: 3 },
        { label: 'mask', sub: b(8), value: 8, hot: true },
      ],
    },
    {
      title: 'Test a bit with AND',
      tag: 'AND',
      body: [
        '**AND** (`&`) gives 1 only where both inputs have a 1. The mask is 0 everywhere else, so every other bit of x is wiped out.',
        'x & 8 = 00001000, which is not zero. So bit 3 of x is set.',
      ],
      lines: [3],
      scene: [X(90, { hot: [3] }), M('mask', 8), R('x & mask', 8, { tones: { 3: 'mint' } })],
      panel: [
        { label: 'x & mask', sub: b(8), value: 8, hot: true },
        { label: 'bit 3', sub: 'result ≠ 0', value: 'set' },
      ],
    },
    {
      title: 'Set a bit with OR',
      tag: 'OR',
      body: [
        '**OR** (`|`) gives 1 where either input has a 1. ORing with a mask forces that bit on and leaves the rest alone.',
        'x | (1 << 2) turns bit 2 on: 01011110, which is 94. If the bit were already 1, nothing would change.',
      ],
      lines: [4],
      scene: [X(90), M('1 << 2', 4), R('x | mask', 94, { hot: [2] })],
      panel: [
        { label: 'before', sub: b(90), value: 90 },
        { label: 'after', sub: b(94), value: 94, hot: true },
      ],
    },
    {
      title: 'Clear a bit with AND NOT',
      tag: 'Clear',
      body: [
        'To turn bit 4 off, flip the mask with **NOT** (`~`): 11101111 has a 0 only at bit 4. AND keeps every bit except that one.',
        'With x = 94: 01011110 & 11101111 = 01001110, which is 78.',
      ],
      lines: [5],
      scene: [X(94, { tones: { 4: 'accent' } }), M('~(1 << 4)', 0xef, { tones: { 4: 'accent' } }), R('x & ~mask', 78, { tones: { 4: 'accent' } })],
      panel: [
        { label: 'x', sub: b(94), value: 94 },
        { label: '~mask', sub: 'all but bit 4', value: b(0xef) },
        { label: 'after', sub: b(78), value: 78, hot: true },
      ],
    },
    {
      title: 'Flip a bit with XOR',
      tag: 'XOR',
      body: [
        '**XOR** (`^`) gives 1 where the inputs differ. XOR with a mask flips that bit, whatever it was.',
        '78 ^ 1 flips bit 0: 01001111, which is 79. Doing it a second time would flip it back to 78.',
      ],
      lines: [6],
      scene: [X(78), M('1 << 0', 1), R('x ^ mask', 79, { hot: [0] })],
      panel: [
        { label: 'before', sub: b(78), value: 78 },
        { label: 'after', sub: b(79), value: 79, hot: true },
      ],
    },
    {
      title: 'Shifts slide every bit',
      tag: 'Shift',
      body: [
        '`x >> 1` slides all bits one place right; the lowest bit falls off. That halves the number, rounding down.',
        '79 >> 1 = 00100111 = 39. The opposite, `x << 1`, doubles: 79 << 1 = 158, as long as nothing falls off the left end.',
      ],
      lines: [7],
      scene: [X(79, { tones: { 0: 'dim' } }), R('x >> 1', 39, { hot: [5, 2, 1, 0] })],
      panel: [
        { label: 'x', sub: b(79), value: 79 },
        { label: 'x >> 1', sub: b(39), value: 39, hot: true },
        { label: 'x << 1', sub: b(158), value: 158 },
      ],
    },
    {
      title: 'Read a group of bits',
      tag: 'Result',
      body: [
        'Combine the tools to pull out a field: `(x >> 4) & 0b1111` reads the top four bits of 79 as a number. Shift the field down to the bottom, then mask off anything above it. 0100 = **4**.',
        'Every operation here is a single CPU instruction on the whole word: **O(1)** time, no extra memory.',
      ],
      lines: [3, 7],
      scene: [X(79, { tones: { 7: 'accent', 6: 'accent', 5: 'accent', 4: 'accent' } }), M('mask 1111', 15), R('(x>>4) & m', 4, { tones: { 3: 'mint', 2: 'mint', 1: 'mint', 0: 'mint' } })],
      panel: [
        { label: 'x >> 4', sub: b(4), value: 4 },
        { label: 'mask', sub: b(15), value: 15 },
        { label: 'field', sub: 'top 4 bits of x', value: 4, hot: true },
              ],
    },
  ],
}
