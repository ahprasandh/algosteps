// Quickselect: find the 5th smallest (index k = 4) of [4, 7, 2, 6, 1, 5, 3] with Lomuto partitions.
const input = [4, 7, 2, 6, 1, 5, 3]
const K = 4

// Run quickselect for real. Record each partition: the range searched and the result.
const rounds = []
let answer
{
  const a = [...input]
  let lo = 0, hi = a.length - 1
  while (true) {
    if (lo === hi) { answer = { a: [...a], i: lo }; break }
    const before = [...a]
    const pivot = a[hi]
    let store = lo
    for (let j = lo; j < hi; j++) if (a[j] < pivot) { [a[store], a[j]] = [a[j], a[store]]; store++ }
    ;[a[store], a[hi]] = [a[hi], a[store]]
    rounds.push({ lo, hi, pivot, before, after: [...a], p: store })
    if (store === K) { answer = { a: [...a], i: store }; break }
    if (K < store) hi = store - 1
    else lo = store + 1
  }
}
const [r1, r2, r3] = rounds

// Bars with the live range lit, discarded bars dimmed, and k always marked.
const bars = (cells, { lo, hi, pivotAt, landed, found, kTag = true, showRange = true }) => {
  const tones = {}
  cells.forEach((_, i) => {
    if (i < lo || i > hi) tones[i] = 'dim'
  })
  if (pivotAt !== undefined) tones[pivotAt] = landed ? 'dark' : 'accent'
  if (found !== undefined) tones[found] = 'mint'
  const pointers = []
  if (pivotAt !== undefined) pointers.push({ i: pivotAt, label: 'p', tone: landed ? 'dark' : 'accent' })
  if (kTag) pointers.push({ i: K, label: 'k', tone: found !== undefined ? 'accent' : 'dark' })
  return {
    type: 'array', id: 'a', title: 'a', bars: true, barScale: 6, cells, tones, pointers,
    range: showRange && lo <= hi ? { from: lo, to: hi, label: 'search here', tone: 'stone' } : undefined,
  }
}
const side = (r) => (K > r.p ? 'right' : 'left')

export default {
  panelTitle: 'Quickselect',
  code: [
    'quickselect(a, k):              // k-th smallest, 0-based',
    '    lo ← 0, hi ← n − 1',
    '    loop:',
    '        if lo = hi: return a[lo]',
    '        p ← partition(a, lo, hi)  // same as quick sort',
    '        if p = k: return a[p]',
    '        if k < p: hi ← p − 1        // answer is on the left',
    '        else: lo ← p + 1            // answer is on the right',
  ],
  steps: [
    {
      title: 'The k-th smallest',
      tag: 'Concept',
      body: [
        'Which value would sit at index **k = 4** if **4, 7, 2, 6, 1, 5, 3** were sorted? That is the 5th smallest.',
        'Sorting first costs O(n log n). **Quickselect** borrows quick sort’s partition but only follows the side that holds index k.',
      ],
      picture: 'Finding the median height in a crowd without lining everyone up.',
      lines: [1, 2],
      scene: [bars(input, { lo: 0, hi: 6 })],
      panel: [
        { label: 'k', sub: 'target index', value: K, hot: true },
        { label: 'range', sub: 'lo..hi', value: '0..6' },
      ],
    },
    {
      title: 'Partition around 3',
      tag: 'Partition',
      body: [
        `Partition the whole array with pivot **${r1.pivot}**, exactly as in quick sort. It lands at index ${r1.p} (dark, tagged \`p\`): ${r1.after.join(', ')}.`,
        `The pivot is now in its sorted position, and ${r1.p} is not ${K}.`,
      ],
      lines: [5],
      scene: [bars(r1.after, { lo: r1.lo, hi: r1.hi, pivotAt: r1.p, landed: true })],
      panel: [
        { label: 'p', sub: 'pivot landed', value: r1.p, hot: true },
        { label: 'k', sub: 'target index', value: K },
      ],
    },
    {
      title: 'Keep only one side',
      tag: 'Discard',
      body: [
        `Since k = ${K} > p = ${r1.p}, the answer must be in the **${side(r1)}** part. The left part can be ignored for good.`,
        `This is the difference from quick sort: we recurse into **one** side, not both. The range shrinks to ${r1.p + 1}..${r1.hi}.`,
      ],
      lines: [8],
      scene: [bars(r1.after, { lo: r1.p + 1, hi: r1.hi })],
      panel: [
        { label: 'lo', sub: 'p + 1', value: r1.p + 1, hot: true },
        { label: 'hi', sub: 'unchanged', value: r1.hi },
      ],
    },
    {
      title: 'Partition around 4',
      tag: 'Partition',
      body: [
        `In ${r2.before.slice(r2.lo, r2.hi + 1).join(', ')} the pivot is **${r2.pivot}**. Nothing is smaller, so it lands at index ${r2.p}.`,
        `${r2.p} < ${K}, so again go ${side(r2)}: range ${r2.p + 1}..${r2.hi}.`,
      ],
      lines: [5, 8],
      scene: [bars(r2.after, { lo: r2.lo, hi: r2.hi, pivotAt: r2.p, landed: true })],
      panel: [
        { label: 'p', sub: 'pivot landed', value: r2.p, hot: true },
        { label: 'next', sub: 'range', value: `${r2.p + 1}..${r2.hi}` },
      ],
    },
    {
      title: 'Partition around 6',
      tag: 'Partition',
      body: [
        `Range ${r3.lo}..${r3.hi} holds ${r3.before.slice(r3.lo, r3.hi + 1).join(', ')}. Pivot **${r3.pivot}** lands at index ${r3.p}, with 5 moved to its left.`,
        `Now k = ${K} < p = ${r3.p}, so this time the answer is on the **left**.`,
      ],
      lines: [5, 7],
      scene: [bars(r3.after, { lo: r3.lo, hi: r3.hi, pivotAt: r3.p, landed: true })],
      panel: [
        { label: 'p', sub: 'pivot landed', value: r3.p, hot: true },
        { label: 'hi', sub: 'p − 1', value: r3.p - 1 },
      ],
    },
    {
      title: 'One value left',
      tag: 'Found',
      body: [
        `The range is just index ${answer.i}, so \`lo = hi\` and we stop: the 5th smallest value is **${answer.a[answer.i]}**.`,
        'Notice the array is still not fully sorted, and it did not need to be.',
      ],
      lines: [4],
      scene: [bars(answer.a, { lo: answer.i, hi: answer.i, found: answer.i })],
      panel: [
        { label: 'answer', sub: 'a[4]', value: answer.a[answer.i], hot: true },
        { label: 'partitions', sub: 'done', value: rounds.length },
      ],
    },
    {
      title: 'Why it is linear on average',
      tag: 'Cost',
      body: [
        'Each partition scans its range once, and a decent pivot roughly halves the range: n + n/2 + n/4 + … ≈ 2n. So quickselect is **O(n)** on average, O(1) extra space.',
        'Like quick sort, consistently bad pivots make it O(n²). A random pivot keeps that rare.',
      ],
      lines: [5, 7, 8],
      scene: [bars(answer.a, { lo: 0, hi: 6, found: answer.i, showRange: false })],
      panel: [
        { label: 'average', sub: 'time', value: 'O(n)', hot: true },
        { label: 'worst', sub: 'bad pivots', value: 'O(n²)' },
        { label: 'scanned', sub: 'here: 7+4+3', value: 14 },
      ],
    },
  ],
}
