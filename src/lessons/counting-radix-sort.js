// Counting sort on small keys, then radix sort on two-digit numbers (one stable pass per digit).
const input = [3, 1, 4, 1, 0, 3, 2, 3]
const K = 5 // keys are 0..4

// Counting sort, run for real.
const count = Array(K).fill(0)
input.forEach((x) => count[x]++)
const prefix = count.reduce((acc, c, i) => [...acc, (acc[i - 1] ?? 0) + c], [])
const place = [] // snapshots of the output while placing from the right
{
  const pos = [...prefix]
  const out = Array(input.length).fill(null)
  for (let i = input.length - 1; i >= 0; i--) {
    const x = input[i]
    pos[x]--
    out[pos[x]] = x
    place.push({ from: i, to: pos[x], x, out: [...out], pos: [...pos] })
  }
}
const sorted = place[place.length - 1].out

// Radix sort (least significant digit first), run for real.
const nums = [53, 21, 38, 12, 45, 31]
const pass = (arr, d) => {
  const bs = Array.from({ length: 10 }, () => [])
  arr.forEach((x) => bs[Math.floor(x / d) % 10].push(x))
  return { bs, out: bs.flat() }
}
const ones = pass(nums, 1)
const tens = pass(ones.out, 10)

// Layers
const IN = (extra = {}) => ({ type: 'array', id: 'in', title: 'input', cells: input, ...extra })
const CNT = (cells, extra = {}) => ({ type: 'array', id: 'cnt', title: 'count', at: [-60, 150], cells, ...extra })
const OUT = (cells, extra = {}) => ({
  type: 'array', id: 'out', title: 'output', at: [-120, 300],
  cells: cells.map((v) => (v === null ? { v: '', tone: 'ghost' } : v)), ...extra,
})
const BK = (bs) => ({
  type: 'buckets', id: 'bk', at: [-80, 140], buckets: bs, cell: 36, gap: 10, chainGap: 40,
  slotText: bs.map((_, i) => `${i}`), labels: bs.map(() => ''),
  tones: Object.fromEntries(bs.map((b, i) => [i, b.length ? 'blush' : 'stone'])),
})
const ROW = (id, title, cells, at, digit, extra = {}) => ({
  type: 'array', id, title, at, cells, cell: 38,
  ...(digit ? { labels: cells.map((x) => `${Math.floor(x / digit) % 10}`) } : { index: false }), ...extra,
})

export default {
  panelTitle: 'Counting',
  code: [
    'countingSort(a, k):                // keys 0..k−1',
    '    count ← k zeros',
    '    for x in a: count[x] ← count[x] + 1',
    '    for v from 1 to k − 1: count[v] ← count[v] + count[v − 1]',
    '    for i from n − 1 down to 0:     // right to left keeps it stable',
    '        count[a[i]] ← count[a[i]] − 1',
    '        out[count[a[i]]] ← a[i]',
    '',
    'radixSort(a):',
    '    for each digit, lowest first:',
    '        stable sort a by that digit',
  ],
  steps: [
    {
      title: 'Sorting without comparing',
      tag: 'Concept',
      body: [
        'Every key in **3, 1, 4, 1, 0, 3, 2, 3** is a small whole number from 0 to 4. That lets us skip comparisons entirely and simply **count** how many of each key there are.',
      ],
      picture: 'Sorting mail into pigeonholes by house number, then emptying the holes in order.',
      lines: [1],
      scene: [IN()],
      panel: [
        { label: 'n', sub: 'values', value: input.length },
        { label: 'k', sub: 'possible keys', value: K, hot: true },
      ],
    },
    {
      title: 'Count each key',
      tag: 'Count',
      body: [
        `One pass over the input fills a \`count\` array indexed by key: ${count.map((c, v) => `${c}× ${v}`).join(', ')}.`,
        'For example, key 3 appears **3** times, so `count[3] = 3`.',
      ],
      lines: [2, 3],
      scene: [IN({ tones: { 0: 'blush', 5: 'blush', 7: 'blush' } }), CNT(count, { hot: [3] })],
      panel: [
        { label: 'count[3]', sub: 'threes seen', value: count[3], hot: true },
        { label: 'total', sub: 'sum of counts', value: input.length },
      ],
    },
    {
      title: 'Running totals',
      tag: 'Prefix sum',
      body: [
        `Add each count to the one before it: ${prefix.join(', ')}. This is a **prefix sum**.`,
        `Now \`count[v]\` says where the block of v's ends. The threes end before slot ${prefix[3]}, so they will fill slots ${prefix[2]} to ${prefix[3] - 1}.`,
      ],
      lines: [4],
      scene: [IN(), CNT(prefix, { hot: [3] }), OUT(Array(input.length).fill(null), { range: { from: prefix[2], to: prefix[3] - 1, label: "3's go here" } })],
      panel: [
        { label: 'count[2]', sub: 'running total', value: prefix[2] },
        { label: 'count[3]', sub: 'running total', value: prefix[3], hot: true },
      ],
    },
    {
      title: 'Place from the right',
      tag: 'Place',
      body: [
        `Walk the input backwards. The last value is 3: decrease \`count[3]\` to ${place[0].pos[3]} and write 3 into slot ${place[0].to}.`,
        `Then ${place[1].x} goes to slot ${place[1].to}, and the next ${place[2].x} to slot ${place[2].to}, just left of the first one. Going right to left keeps equal keys in their original order, which makes the sort **stable**.`,
      ],
      lines: [5, 6, 7],
      scene: [
        IN({ hot: [5], tones: { 6: 'blush', 7: 'blush' }, pointers: [{ i: 5, label: 'i', tone: 'accent' }] }),
        CNT(place[2].pos, { hot: [3] }),
        OUT(place[2].out, { hot: [place[2].to] }),
      ],
      panel: [
        { label: 'count[3]', sub: 'after two 3s', value: place[2].pos[3], hot: true },
        { label: 'placed', sub: 'from the right', value: 3 },
      ],
    },
    {
      title: 'Counting sort done',
      tag: 'Result',
      body: [
        `After all ${input.length} values the output is **${sorted.join(', ')}**.`,
        'Two passes over the input plus one over the counts: **O(n + k)** time and O(n + k) space. Great when k is small; useless for keys like arbitrary 64-bit numbers.',
      ],
      lines: [5, 6, 7],
      scene: [IN({ tone: 'dim' }), CNT(place[place.length - 1].pos, { tone: 'dim' }), OUT(sorted, { range: { from: 0, to: input.length - 1, label: 'sorted', tone: 'mint' } })],
      panel: [
        { label: 'time', sub: 'n values, k keys', value: 'O(n + k)', hot: true },
        { label: 'stable', sub: 'equal keys in order', value: 'yes' },
      ],
    },
    {
      title: 'Radix: ones digit first',
      tag: 'Radix',
      body: [
        `For bigger numbers like **${nums.join(', ')}**, sort one digit at a time with a stable counting pass. Start with the **ones** digit (shown under each number).`,
        `Drop each number into the bucket for its ones digit, then read the buckets 0 to 9: ${ones.out.join(', ')}.`,
      ],
      lines: [9, 10, 11],
      scene: [
        ROW('rin', 'input', nums, [0, 0], 1),
        BK(ones.bs),
        ROW('rout', 'by ones', ones.out, [140, 400], 0, { tone: 'blush' }),
      ],
      panel: [
        { label: 'digit', sub: 'current pass', value: 'ones', hot: true },
        { label: 'buckets', sub: 'digits 0..9', value: 10 },
      ],
    },
    {
      title: 'Then the tens digit',
      tag: 'Radix',
      body: [
        `Now bucket ${ones.out.join(', ')} by the **tens** digit. 31 and 38 share bucket 3 and keep the order the ones pass gave them, because each pass is stable.`,
        `Reading the buckets gives **${tens.out.join(', ')}**: sorted.`,
      ],
      lines: [10, 11],
      scene: [
        ROW('rin', 'by ones', ones.out, [0, 0], 10),
        BK(tens.bs),
        ROW('rout', 'sorted', tens.out, [140, 400], 0, { tone: 'mint' }),
      ],
      panel: [
        { label: 'digit', sub: 'current pass', value: 'tens', hot: true },
        { label: 'passes', sub: 'one per digit', value: 2 },
      ],
    },
    {
      title: 'What it costs',
      tag: 'Cost',
      body: [
        'Radix sort does one O(n + b) pass per digit, where b is the base (10 here). With d digits that is **O(d · (n + b))**, linear when d is small.',
        'Neither sort compares two values with each other, which is how they beat the O(n log n) limit of comparison sorts. The price: they only work on keys made of small digits or integers.',
      ],
      lines: [1, 9],
      scene: [ROW('rin', 'radix', tens.out, [0, 0], 0, { tone: 'mint' }), { type: 'array', id: 'out', title: 'counting', at: [-60, 150], cells: sorted, index: false, tone: 'mint' }],
      panel: [
        { label: 'counting', sub: 'time', value: 'O(n + k)' },
        { label: 'radix', sub: 'time', value: 'O(d(n + b))', hot: true },
      ],
    },
  ],
}
