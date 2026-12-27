// Merge sort on 8 values. Each recursion level is drawn as its own row of small arrays.
const input = [6, 3, 8, 1, 5, 2, 7, 4]
const N = input.length
const LEVEL_Y = 105 // screen distance between level rows
const CELL = 40     // cell + gap along a row
const GROUP_GAP = 26
const COS = Math.cos(Math.PI / 6)

const sizeAt = (L) => N >> L // level 0: 8, 1: 4, 2: 2, 3: 1
const chunks = (a, s) => Array.from({ length: a.length / s }, (_, g) => a.slice(g * s, g * s + s))
const sortedChunks = (s) => chunks(input, s).map((c) => [...c].sort((x, y) => x - y))

// Plan position of group g on level L: slide along the row direction, then drop down per level.
const groupAt = (L, g) => {
  const wx = g * sizeAt(L) * CELL + g * GROUP_GAP
  return [wx * COS - L * 40, wx / 2 + L * LEVEL_Y]
}

// One row of the recursion: `groups` is a list of arrays (or null to hide the row).
const level = (L, groups, opts = {}) =>
  groups.map((cells, g) => ({
    type: 'array', id: `L${L}g${g}`, at: groupAt(L, g), cells, index: false,
    title: g === 0 ? opts.title ?? `level ${L}` : undefined,
    tone: opts.tone, ...(opts.each ? opts.each(g) : {}),
  }))

// Run the final merge for real and record the state after every output write.
const left = sortedChunks(4)[0], right = sortedChunks(4)[1]
const mergeFrames = []
{
  let i = 0, j = 0
  const out = []
  while (i < left.length || j < right.length) {
    const takeLeft = j >= right.length || (i < left.length && left[i] <= right[j])
    out.push(takeLeft ? left[i++] : right[j++])
    mergeFrames.push({ i, j, out: [...out] })
  }
}

// Scene for the final merge after `k` outputs have been written.
const mergeScene = (k) => {
  const f = k === 0 ? { i: 0, j: 0, out: [] } : mergeFrames[k - 1]
  const runs = [left, right].map((run, g) => {
    const p = g === 0 ? f.i : f.j
    const tones = {}
    run.forEach((_, t) => { if (t < p) tones[t] = 'dim' })
    const ptr = p < run.length ? [{ i: p, label: g === 0 ? 'i' : 'j', tone: 'accent' }] : []
    return { type: 'array', id: `L1g${g}`, at: groupAt(1, g), cells: run, index: false, tones, hot: p < run.length ? [p] : [], pointers: ptr, title: g === 0 ? 'halves' : undefined }
  })
  const cells = Array.from({ length: N }, (_, t) => (t < f.out.length ? { v: f.out[t], tone: t === f.out.length - 1 ? 'dark' : 'blush' } : { v: '', tone: 'ghost' }))
  return [{ type: 'array', id: 'L0g0', at: groupAt(0, 0), cells, index: false, title: 'output' }, ...runs]
}

const pairs = sortedChunks(2), fours = sortedChunks(4)

export default {
  panelTitle: 'Merge sort',
  code: [
    'mergeSort(a):',
    '    if length(a) ≤ 1: return a          // base case',
    '    mid ← length(a) / 2',
    '    L ← mergeSort(a[0 .. mid])',
    '    R ← mergeSort(a[mid .. end])',
    '    return merge(L, R)',
    '',
    'merge(L, R):',
    '    i ← 0, j ← 0, out ← []',
    '    while both have values left:',
    '        take the smaller of L[i], R[j] into out',
    '    append whatever remains',
  ],
  steps: [
    {
      title: 'Sort by splitting',
      tag: 'Concept',
      body: [
        'Merge sort sorts **6, 3, 8, 1, 5, 2, 7, 4** in two phases: split the array in half again and again, then **merge** the pieces back together in order.',
        'Merging two lists that are already sorted is easy, and that is the whole trick.',
      ],
      picture: 'Two sorted stacks of exam papers: keep taking the top sheet with the lower score.',
      lines: [1],
      scene: [...level(0, [input])],
      panel: [{ label: 'n', sub: 'values', value: N }],
    },
    {
      title: 'Split in half',
      tag: 'Divide',
      body: ['Cut at the middle: **6, 3, 8, 1** on the left, **5, 2, 7, 4** on the right. Each half is the same problem, half the size.'],
      lines: [3, 4, 5],
      scene: [...level(0, [input], { tone: 'dim' }), ...level(1, chunks(input, 4), { tone: 'blush' })],
      panel: [
        { label: 'mid', sub: 'cut point', value: 4, hot: true },
        { label: 'pieces', sub: 'on level 1', value: 2 },
      ],
    },
    {
      title: 'Down to single values',
      tag: 'Base case',
      body: [
        'Keep cutting: halves of 4 become pairs, pairs become singles.',
        'A single value is already sorted, so this is the **base case**. Getting here took log₂ 8 = 3 levels of cuts.',
      ],
      lines: [2],
      scene: [
        ...level(0, [input], { tone: 'dim' }), ...level(1, chunks(input, 4), { tone: 'dim' }),
        ...level(2, chunks(input, 2), { tone: 'dim' }), ...level(3, chunks(input, 1), { tone: 'blush' }),
      ],
      panel: [
        { label: 'levels', sub: 'of cuts', value: 3, hot: true },
        { label: 'pieces', sub: 'size 1', value: 8 },
      ],
    },
    {
      title: 'Merge singles into pairs',
      tag: 'Merge',
      body: [
        'Now climb back up. Each pair merges its two singles: 6 and 3 become **3, 6**; 8 and 1 become **1, 8**; then 2, 5 and 4, 7.',
      ],
      lines: [6, 11],
      scene: [
        ...level(0, [input], { tone: 'dim' }), ...level(1, chunks(input, 4), { tone: 'dim' }),
        ...level(2, pairs, { tone: 'blush' }), ...level(3, chunks(input, 1), { tone: 'dim' }),
      ],
      panel: [{ label: 'level 2', sub: 'sorted pairs', value: 4, hot: true }],
    },
    {
      title: 'Merge pairs into fours',
      tag: 'Merge',
      body: [
        'Merging 3, 6 with 1, 8 gives **1, 3, 6, 8**. Merging 2, 5 with 4, 7 gives **2, 4, 5, 7**.',
        'Every merge only compares the front values of its two lists, because each list is already in order.',
      ],
      lines: [6, 10, 11],
      scene: [
        ...level(0, [input], { tone: 'dim' }), ...level(1, fours, { tone: 'blush' }),
        ...level(2, pairs, { tone: 'dim' }),
      ],
      panel: [{ label: 'level 1', sub: 'sorted fours', value: 2, hot: true }],
    },
    {
      title: 'Final merge: two pointers',
      tag: 'Two pointers',
      body: [
        '`i` points at the front of 1, 3, 6, 8 and `j` at the front of 2, 4, 5, 7. Compare, copy the smaller one out, advance that pointer.',
        `After three moves the output holds **${mergeFrames[2].out.join(', ')}**. Now 6 is up against 4: 4 is smaller, so it goes next.`,
      ],
      lines: [9, 10, 11],
      scene: mergeScene(3),
      panel: [
        { label: 'L[i]', sub: `i = ${mergeFrames[2].i}`, value: left[mergeFrames[2].i] },
        { label: 'R[j]', sub: `j = ${mergeFrames[2].j}`, value: right[mergeFrames[2].j], hot: true },
        { label: 'out', sub: 'written', value: 3 },
      ],
    },
    {
      title: 'One side runs out',
      tag: 'Merge',
      body: [
        `After seven moves the right half is used up and the output is ${mergeFrames[6].out.join(', ')}.`,
        'Whatever is left on the other side is already sorted and bigger than everything copied, so 8 is simply **appended**.',
      ],
      lines: [12],
      scene: mergeScene(7),
      panel: [
        { label: 'L[i]', sub: `i = ${mergeFrames[6].i}`, value: left[mergeFrames[6].i], hot: true },
        { label: 'right', sub: 'remaining', value: 0 },
        { label: 'out', sub: 'written', value: 7 },
      ],
    },
    {
      title: 'Sorted, in n log n',
      tag: 'Result',
      body: [
        'The output is **1, 2, 3, 4, 5, 6, 7, 8**.',
        'There are log n levels and each level copies all n values once, so merge sort is **O(n log n)** in every case. It needs O(n) extra space for the output, and it is stable.',
      ],
      lines: [6],
      scene: [
        ...level(0, [[...input].sort((a, b) => a - b)], { title: 'sorted', tone: 'mint' }),
        ...level(1, fours, { tone: 'dim' }), ...level(2, pairs, { tone: 'dim' }),
      ],
      panel: [
        { label: 'time', sub: 'every case', value: 'O(n log n)', hot: true },
        { label: 'space', sub: 'merge buffer', value: 'O(n)' },
        { label: 'levels', sub: 'log₂ 8', value: 3 },
      ],
    },
  ],
}
