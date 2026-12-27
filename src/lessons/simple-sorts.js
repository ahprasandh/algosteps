// Simple sorts on [5, 2, 4, 1, 3]. Main walkthrough: insertion sort. Bubble and selection are contrasted at the end.
const input = [5, 2, 4, 1, 3]

// Run insertion sort and keep a snapshot after each key is placed.
const ins = [] // { i, key, from, to, shifts, after }
{
  const a = [...input]
  for (let i = 1; i < a.length; i++) {
    const key = a[i]
    let j = i - 1
    while (j >= 0 && a[j] > key) { a[j + 1] = a[j]; j-- }
    a[j + 1] = key
    ins.push({ i, key, to: j + 1, shifts: i - (j + 1), after: [...a] })
  }
}
// One pass of bubble sort and one pass of selection sort, run for real.
const bubble1 = (() => {
  const a = [...input]
  let swaps = 0
  for (let j = 0; j < a.length - 1; j++) if (a[j] > a[j + 1]) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; swaps++ }
  return { a, swaps }
})()
const select1 = (() => {
  const a = [...input]
  let m = 0
  for (let j = 1; j < a.length; j++) if (a[j] < a[m]) m = j
  ;[a[0], a[m]] = [a[m], a[0]]
  return { a, from: m }
})()

const before = (k) => (k === 0 ? input : ins[k - 1].after)

// Bars for the main array. `sorted` = length of the sorted prefix (blush). Optional lifted key.
const bars = ({ cells, sorted = 0, hot = [], lift = {}, pointers = [], tones = {}, id = 'a', at, title = 'a', range }) => ({
  type: 'array', id, at, title, bars: true, barScale: 6,
  cells: cells.map((v, i) => (lift[i] ? { v, lift: lift[i] } : v)),
  hot, pointers,
  tones: { ...Object.fromEntries(cells.map((_, i) => [i, i < sorted ? 'blush' : 'stone'])), ...Object.fromEntries(hot.map((i) => [i, 'accent'])), ...tones },
  range: range ?? (sorted ? { from: 0, to: sorted - 1, label: 'sorted' } : undefined),
})

// Step showing key k lifted out (before), and step showing it dropped in (after).
const liftStep = (k) => {
  const s = ins[k]
  return bars({ cells: before(k), sorted: s.i, hot: [s.i], lift: { [s.i]: 26 }, pointers: [{ i: s.i, label: `key ${s.key}`, tone: 'accent' }] })
}
const placeStep = (k) => {
  const s = ins[k]
  const tones = {}
  for (let t = s.to + 1; t <= s.i; t++) tones[t] = 'dark' // values that slid right
  return bars({ cells: s.after, sorted: s.i + 1, hot: [s.to], tones, pointers: [{ i: s.to, label: `${s.key} placed`, tone: 'accent' }] })
}

export default {
  panelTitle: 'Insertion sort',
  code: [
    'insertionSort(a):',
    '    for i from 1 to n − 1:',
    '        key ← a[i]                  // lift it out',
    '        j ← i − 1',
    '        while j ≥ 0 and a[j] > key:',
    '            a[j + 1] ← a[j]          // slide bigger values right',
    '            j ← j − 1',
    '        a[j + 1] ← key              // drop into the gap',
  ],
  steps: [
    {
      title: 'Three simple sorts',
      tag: 'Concept',
      body: [
        'Bubble, selection and insertion sort all grow a **sorted region** one value at a time. They are short to write and fine for small inputs.',
        'We will sort **5, 2, 4, 1, 3** with insertion sort, then compare the other two. A lone first value, 5, already counts as sorted.',
      ],
      picture: 'Picking up playing cards one by one and sliding each into place in your hand.',
      lines: [1],
      scene: [bars({ cells: input, sorted: 1 })],
      panel: [
        { label: 'n', sub: 'values', value: input.length },
        { label: 'sorted', sub: 'prefix length', value: 1, hot: true },
      ],
    },
    {
      title: 'Lift the next key',
      tag: 'Step',
      body: [
        `Take the next value, **key = ${ins[0].key}**, out of the row. That leaves a gap at index ${ins[0].i}.`,
        `Compare leftward: 5 > 2, so 5 slides right into the gap.`,
      ],
      lines: [2, 3, 4, 5],
      scene: [liftStep(0)],
      panel: [
        { label: 'i', sub: 'next unsorted', value: ins[0].i },
        { label: 'key', sub: 'lifted value', value: ins[0].key, hot: true },
      ],
    },
    {
      title: 'Drop it in the gap',
      tag: 'Insert',
      body: [
        `Nothing is left to compare, so ${ins[0].key} drops into index ${ins[0].to}.`,
        `Next key ${ins[1].key}: only 5 is bigger, so 5 **shifts** right (dark bar) and ${ins[1].key} lands at index ${ins[1].to}. Sorted prefix: ${ins[1].after.slice(0, 3).join(', ')}.`,
      ],
      lines: [6, 8],
      scene: [placeStep(1)],
      panel: [
        { label: 'sorted', sub: 'prefix', value: ins[1].after.slice(0, 3).join(' '), hot: true },
        { label: 'shifts', sub: 'for key 4', value: ins[1].shifts },
      ],
    },
    {
      title: 'A small key travels far',
      tag: 'Step',
      body: [
        `Now **key = ${ins[2].key}**. It is smaller than everything sorted so far: 5, 4 and 2 must all slide right.`,
        'This is the worst case for one key: it compares against the whole sorted prefix.',
      ],
      lines: [3, 5, 6, 7],
      scene: [liftStep(2)],
      panel: [
        { label: 'key', sub: 'lifted value', value: ins[2].key, hot: true },
        { label: 'to beat', sub: 'sorted values', value: 3 },
      ],
    },
    {
      title: 'Three shifts, one drop',
      tag: 'Insert',
      body: [
        `After ${ins[2].shifts} shifts, ${ins[2].key} lands at index ${ins[2].to}. The array is now ${ins[2].after.join(', ')}.`,
      ],
      lines: [8],
      scene: [placeStep(2)],
      panel: [
        { label: 'shifts', sub: 'for key 1', value: ins[2].shifts, hot: true },
        { label: 'sorted', sub: 'prefix length', value: 4 },
      ],
    },
    {
      title: 'Last key, sorted',
      tag: 'Insert',
      body: [
        `Key ${ins[3].key}: 5 and 4 slide right, 2 is smaller so we stop. ${ins[3].key} drops into index ${ins[3].to}.`,
        `Result: **${ins[3].after.join(', ')}**. Total shifts: ${ins.reduce((s, x) => s + x.shifts, 0)}, one per out-of-order pair.`,
      ],
      lines: [5, 8],
      scene: [placeStep(3)],
      panel: [
        { label: 'shifts', sub: 'for key 3', value: ins[3].shifts },
        { label: 'total', sub: 'all shifts', value: ins.reduce((s, x) => s + x.shifts, 0), hot: true },
      ],
    },
    {
      title: 'Bubble and selection',
      tag: 'Compare',
      body: [
        `**Bubble sort** walks the row swapping neighbours that are out of order. One pass on 5, 2, 4, 1, 3 makes ${bubble1.swaps} swaps and carries the largest, 5, to the end.`,
        `**Selection sort** scans for the smallest value and swaps it to the front: 1 jumps from index ${select1.from} to 0 in a single swap.`,
      ],
      lines: [1],
      scene: [
        bars({ id: 'b', title: 'bubble', cells: bubble1.a, tones: { 4: 'dark' }, pointers: [{ i: 4, label: 'largest' }] }),
        bars({ id: 's', title: 'select', at: [0, 170], cells: select1.a, tones: { 0: 'dark', [select1.from]: 'accent' }, pointers: [{ i: 0, label: 'smallest' }, { i: select1.from, label: 'swapped', tone: 'accent' }] }),
      ],
      panel: [
        { label: 'bubble', sub: 'after pass 1', value: bubble1.a.join(' ') },
        { label: 'selection', sub: 'after pass 1', value: select1.a.join(' ') },
      ],
    },
    {
      title: 'Which one to use',
      tag: 'Result',
      body: [
        'All three take **O(n²)** time in the worst case and O(1) extra space.',
        'Insertion sort is the usual pick: it is stable, and on nearly sorted data it does almost no shifting, so it runs close to O(n). Selection sort makes the fewest writes, at most n − 1 swaps.',
      ],
      lines: [2, 5],
      scene: [bars({ cells: ins[3].after, sorted: 5, range: { from: 0, to: 4, label: 'sorted' } })],
      panel: [
        { label: 'insertion', sub: 'best / worst', value: 'n / n²', hot: true },
        { label: 'bubble', sub: 'best / worst', value: 'n / n²' },
        { label: 'selection', sub: 'always', value: 'n²' },
      ],
    },
  ],
}
