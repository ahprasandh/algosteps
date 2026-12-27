// Subsets of {a, b, c} as an include / exclude decision tree.
// Node ids are the choices made so far: 'T' = take, 'S' = skip (root is '').
const items = ['a', 'b', 'c']
const N = items.length
const label = (p) => p.split('').map((ch, i) => (ch === 'T' ? items[i] : '')).join('') || '{}'

// preorder (take branch first) = the order the recursion visits nodes
const order = []
const walk = (p) => { order.push(p); if (p.length < N) { walk(p + 'T'); walk(p + 'S') } }
walk('')
const leafX = (p) => parseInt(p.replace(/T/g, '0').replace(/S/g, '1') || '0', 2)
const X = (p) => {
  const span = 1 << (N - p.length)
  return (leafX(p.padEnd(N, 'T')) + (span - 1) / 2 - 3.5) * 72
}

// cur = node the recursion is at (null = finished)
function tree(cur) {
  const upto = cur === null ? order.length - 1 : order.indexOf(cur)
  const seen = new Set(order.slice(0, upto + 1))
  const onPath = (p) => cur !== null && cur.startsWith(p)
  const tone = (p) => {
    if (!seen.has(p)) return 'ghost'
    if (p === cur) return 'accent'
    if (p.length === N) return 'mint'
    if (onPath(p)) return 'blush'
    return 'stone'
  }
  const nodes = order.map((p) => ({ id: p || 'root', x: X(p), y: p.length * 85, label: label(p), tone: tone(p) }))
  const edges = order.filter((p) => p).map((p) => {
    const parent = p.slice(0, -1)
    const take = p.endsWith('T')
    return {
      from: parent || 'root', to: p,
      w: take ? '+' + items[p.length - 1] : undefined,
      tone: !seen.has(p) ? 'ghost' : onPath(p) ? 'accent' : 'dark',
    }
  })
  const recorded = order.slice(0, upto + 1).filter((p) => p.length === N)
  const out = Array.from({ length: 8 }, (_, i) =>
    i < recorded.length ? { v: label(recorded[i]), tone: recorded[i] === cur ? 'accent' : 'mint' } : { v: '', tone: 'ghost' })
  return [
    { type: 'graph', id: 't', nodes, edges },
    ...items.map((it, d) => ({ type: 'text', id: `lvl${d}`, at: [-330, d * 85 + 42], text: `${it}?`, cls: 'blabel' })),
    { type: 'array', id: 'out', title: 'found', at: [-170, 330], cells: out, index: false },
  ]
}

export default {
  panelTitle: 'Recursion',
  code: [
    'subsets(i, chosen):',
    '    if i = n:',
    '        record(copy of chosen)        // a leaf',
    '        return',
    '    chosen.add(items[i])              // take it',
    '    subsets(i + 1, chosen)',
    '    chosen.removeLast()               // undo',
    '    subsets(i + 1, chosen)            // skip it',
  ],
  steps: [
    {
      title: 'Yes or no, three times',
      tag: 'Concept',
      body: [
        'To list every subset of {a, b, c}, make one decision per item: **take it or skip it**.',
        'Three yes/no decisions give 2 × 2 × 2 = 8 subsets. Drawn out, the decisions form a tree: left edges take the item, right edges skip it.',
      ],
      picture: 'Packing a bag: for each item on the shelf you either put it in or leave it.',
      lines: [1],
      scene: tree(''),
      panel: [
        { label: 'items', sub: 'n', value: 3 },
        { label: 'subsets', sub: '2ⁿ', value: 8 },
        { label: 'chosen', sub: 'right now', value: '{}', hot: true },
      ],
    },
    {
      title: 'Take a',
      tag: 'Choose',
      body: ['First decision: take a. Add it to `chosen` and recurse to decide about b.'],
      lines: [5, 6],
      scene: tree('T'),
      panel: [
        { label: 'i', sub: 'deciding item', value: 'b' },
        { label: 'chosen', sub: 'right now', value: 'a', hot: true },
      ],
    },
    {
      title: 'Take b, take c: a leaf',
      tag: 'Base case',
      body: [
        'Keep taking: b, then c. Now every item has been decided (i = 3), so `chosen` is a complete subset.',
        'Record **abc**. This is the first leaf.',
      ],
      lines: [2, 3, 4],
      scene: tree('TTT'),
      panel: [
        { label: 'i', sub: 'all decided', value: 3 },
        { label: 'chosen', sub: 'recorded', value: 'abc', hot: true },
        { label: 'found', sub: 'so far', value: 1 },
      ],
    },
    {
      title: 'Undo c, then skip it',
      tag: 'Backtrack',
      body: [
        'Return to the level that decided c. Remove c from `chosen` (the **undo**), then try the other branch: skip c.',
        'That reaches another leaf: **ab**.',
      ],
      lines: [7, 8],
      scene: tree('TTS'),
      panel: [
        { label: 'chosen', sub: 'recorded', value: 'ab', hot: true },
        { label: 'found', sub: 'so far', value: 2 },
      ],
    },
    {
      title: 'Back up to b',
      tag: 'Backtrack',
      body: [
        'Both c branches under ab are done, so go up one more level, remove b, and skip it.',
        'Deciding c again gives **ac** and then **a**. All 4 subsets that contain a are found.',
      ],
      lines: [7, 8],
      scene: tree('TSS'),
      panel: [
        { label: 'chosen', sub: 'recorded', value: 'a', hot: true },
        { label: 'found', sub: 'so far', value: 4 },
      ],
    },
    {
      title: 'The skip-a half',
      tag: 'Backtrack',
      body: [
        'Finally undo a at the root and skip it. The right half repeats the same pattern without a: **bc, b, c** and the empty set **{}**.',
      ],
      lines: [7, 8],
      scene: tree('SSS'),
      panel: [
        { label: 'chosen', sub: 'recorded', value: '{}', hot: true },
        { label: 'found', sub: 'all of them', value: 8 },
      ],
    },
    {
      title: 'Every leaf is a subset',
      tag: 'Result',
      body: [
        'The 8 leaves are exactly the 8 subsets, each found once. Choose, recurse, undo: that is the **backtracking** pattern.',
        'There are 2ⁿ leaves and copying each one costs up to n, so the time is **O(n · 2ⁿ)**. The recursion is only n deep.',
      ],
      lines: [1, 3],
      scene: tree(null),
      panel: [
        { label: 'subsets', sub: '2³', value: 8, hot: true },
        { label: 'time', sub: 'leaves × copy', value: 'n · 2ⁿ' },
        { label: 'depth', sub: 'recursion', value: 'n' },
      ],
    },
  ],
}
