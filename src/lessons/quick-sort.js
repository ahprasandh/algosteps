// Quick sort (Lomuto partition, last element as pivot) on [4, 7, 2, 6, 1, 5, 3].
const input = [4, 7, 2, 6, 1, 5, 3]

// Run quick sort for real and record a snapshot after every event.
const frames = []
{
  const a = [...input]
  const final = new Set()
  const snap = (ev, lo, hi, store, j, extra = {}) =>
    frames.push({ ev, a: [...a], lo, hi, store, j, final: new Set(final), ...extra })
  const sort = (lo, hi) => {
    if (lo > hi) return
    if (lo === hi) { final.add(lo); snap('single', lo, hi); return }
    const pivot = a[hi]
    let store = lo
    snap('start', lo, hi, store, lo, { pivot })
    for (let j = lo; j < hi; j++) {
      if (a[j] < pivot) {
        ;[a[store], a[j]] = [a[j], a[store]]
        store++
        snap('swap', lo, hi, store, j, { pivot, moved: store - 1 })
      }
    }
    ;[a[store], a[hi]] = [a[hi], a[store]]
    final.add(store)
    snap('place', lo, hi, store, hi, { pivot, p: store })
    sort(lo, store - 1)
    sort(store + 1, hi)
  }
  sort(0, input.length - 1)
}
const find = (ev, pivot, nth = 0) => frames.filter((f) => f.ev === ev && f.pivot === pivot)[nth]

// Draw one snapshot as bars. Out-of-range bars dim, settled pivots dark, the "< pivot" zone blush.
const bars = (f, { showJ = true, pointers } = {}) => {
  const tones = {}
  f.a.forEach((_, i) => {
    if (f.final.has(i)) tones[i] = 'dark'
    else if (i < f.lo || i > f.hi) tones[i] = 'dim'
    else if (f.ev !== 'place' && i === f.hi) tones[i] = 'accent'
    else if (f.store !== undefined && i < f.store) tones[i] = 'blush'
  })
  if (f.ev === 'place') tones[f.p] = 'accent'
  const ptr = pointers ?? [
    ...(f.ev !== 'place' ? [{ i: f.hi, label: 'pivot', tone: 'accent' }] : [{ i: f.p, label: 'pivot', tone: 'accent' }]),
    ...(showJ && f.ev === 'swap' ? [{ i: f.j, label: 'j' }] : []),
    ...(f.ev === 'swap' ? [{ i: f.store, label: 'store' }] : []),
  ]
  const range = f.ev === 'place'
    ? (f.p > f.lo ? { from: f.lo, to: f.p - 1, label: `< ${f.pivot}` } : undefined)
    : f.store > f.lo ? { from: f.lo, to: f.store - 1, label: `< ${f.pivot}` } : undefined
  return { type: 'array', id: 'a', title: 'a', bars: true, barScale: 6, cells: f.a, tones, pointers: ptr, range }
}

const p3 = find('place', 3), p4 = find('place', 4), p6 = find('place', 6), p1 = find('place', 1)
const sw1 = find('swap', 3, 0), sw2 = find('swap', 3, 1)
const done = frames[frames.length - 1]

export default {
  panelTitle: 'Partition',
  code: [
    'quickSort(a, lo, hi):',
    '    if lo ≥ hi: return',
    '    p ← partition(a, lo, hi)',
    '    quickSort(a, lo, p − 1)',
    '    quickSort(a, p + 1, hi)',
    '',
    'partition(a, lo, hi):              // Lomuto',
    '    pivot ← a[hi], store ← lo',
    '    for j from lo to hi − 1:',
    '        if a[j] < pivot:',
    '            swap a[store], a[j]; store ← store + 1',
    '    swap a[store], a[hi]',
    '    return store',
  ],
  steps: [
    {
      title: 'Pick a pivot',
      tag: 'Concept',
      body: [
        'Quick sort picks one value, the **pivot**, and rearranges the array so smaller values sit left of it and larger values right. Then the pivot is in its final place.',
        'For **4, 7, 2, 6, 1, 5, 3** we take the last value, **3**, as the pivot.',
      ],
      picture: 'Lining people up by height: pick one person, short people step left, tall people step right.',
      lines: [7, 8],
      scene: [bars(frames[0])],
      panel: [
        { label: 'pivot', sub: 'a[hi]', value: 3, hot: true },
        { label: 'store', sub: 'next small slot', value: 0 },
      ],
    },
    {
      title: 'Small values move left',
      tag: 'Swap',
      body: [
        '`j` scans from the left. 4 and 7 are not smaller than 3, so they stay put.',
        `At j = ${sw1.j}, **2 < 3**: swap it into slot \`store = 0\`, then move store to 1. The blush zone holds everything known to be smaller than the pivot.`,
      ],
      lines: [9, 10, 11],
      scene: [bars(sw1)],
      panel: [
        { label: 'j', sub: 'scanning', value: sw1.j },
        { label: 'store', sub: 'next small slot', value: sw1.store, hot: true },
      ],
    },
    {
      title: 'One more small value',
      tag: 'Swap',
      body: [
        `6 is skipped. At j = ${sw2.j}, **1 < 3**: swap it with the 7 in slot 1. Now store = ${sw2.store}.`,
        '5 is skipped too, and the scan ends.',
      ],
      lines: [10, 11],
      scene: [bars(sw2)],
      panel: [
        { label: 'j', sub: 'scanning', value: sw2.j },
        { label: 'store', sub: 'next small slot', value: sw2.store, hot: true },
      ],
    },
    {
      title: 'Drop the pivot in place',
      tag: 'Partition',
      body: [
        `Swap the pivot into slot ${p3.p}: the array is ${p3.a.join(', ')}.`,
        `Everything left of index ${p3.p} is smaller, everything right is larger. 3 is **final** (dark) and never moves again.`,
      ],
      lines: [12, 13],
      scene: [bars(p3)],
      panel: [
        { label: 'p', sub: 'pivot index', value: p3.p, hot: true },
        { label: 'left', sub: 'to sort', value: '2 1' },
        { label: 'right', sub: 'to sort', value: '6 7 5 4' },
      ],
    },
    {
      title: 'Recurse on the left',
      tag: 'Recurse',
      body: [
        'Now sort each side on its own. The left side is 2, 1 with pivot 1. Nothing is smaller, so 1 swaps to the front, and the lone 2 is a **base case**.',
      ],
      lines: [4],
      scene: [bars(frames.find((f) => f.ev === 'single' && f.lo === 1), { pointers: [{ i: p1.p, label: 'pivot 1' }] })],
      panel: [
        { label: 'range', sub: 'lo..hi', value: '0..1', hot: true },
        { label: 'settled', sub: 'values final', value: 3 },
      ],
    },
    {
      title: 'Recurse on the right',
      tag: 'Recurse',
      body: [
        `The right side 6, 7, 5, 4 uses pivot **4**. Nothing there is smaller, so 4 swaps straight to index ${p4.p}.`,
        `That leaves ${p4.a.slice(4).join(', ')} to sort.`,
      ],
      lines: [5, 12],
      scene: [bars(p4)],
      panel: [
        { label: 'range', sub: 'lo..hi', value: '3..6', hot: true },
        { label: 'p', sub: 'pivot index', value: p4.p },
      ],
    },
    {
      title: 'Last partition',
      tag: 'Partition',
      body: [
        `On 7, 5, 6 the pivot is **6**. 5 is smaller and moves left, then 6 lands at index ${p6.p}. The 5 on its left and the 7 on its right are alone, so both are base cases and need no work.`,
      ],
      lines: [9, 10, 11, 12],
      scene: [bars(p6)],
      panel: [
        { label: 'range', sub: 'lo..hi', value: '4..6', hot: true },
        { label: 'p', sub: 'pivot index', value: p6.p },
      ],
    },
    {
      title: 'Sorted in place',
      tag: 'Result',
      body: [
        `Result: **${done.a.join(', ')}**, with no extra array.`,
        'When pivots split near the middle there are about log n levels of O(n) work: **O(n log n)** on average. A bad pivot every time (say, an already sorted array with last-element pivots) gives O(n²). Picking a random pivot makes that very unlikely. Quick sort is in place but not stable.',
      ],
      lines: [3, 4, 5],
      scene: [{ type: 'array', id: 'a', title: 'a', bars: true, barScale: 6, cells: done.a, tone: 'mint', range: { from: 0, to: 6, label: 'sorted', tone: 'mint' } }],
      panel: [
        { label: 'average', sub: 'time', value: 'O(n log n)', hot: true },
        { label: 'worst', sub: 'bad pivots', value: 'O(n²)' },
        { label: 'space', sub: 'recursion', value: 'O(log n)' },
      ],
    },
  ],
}
