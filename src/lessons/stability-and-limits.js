// Stability (equal keys tagged a/b) and the n log n lower bound for comparison sorts.
const input = [
  { k: 3, t: '3a' }, { k: 1, t: '1' }, { k: 2, t: '2a' }, { k: 3, t: '3b' }, { k: 2, t: '2b' },
]
const show = (arr) => arr.map((x) => x.t)

// Stable: insertion sort (only moves a value past strictly bigger ones). Run for real.
const stable = (() => {
  const a = [...input]
  for (let i = 1; i < a.length; i++) {
    const key = a[i]
    let j = i - 1
    while (j >= 0 && a[j].k > key.k) { a[j + 1] = a[j]; j-- }
    a[j + 1] = key
  }
  return a
})()

// Unstable: selection sort, recording the array before each swap.
const sel = []
{
  const a = [...input]
  for (let i = 0; i < a.length - 1; i++) {
    let m = i
    for (let j = i + 1; j < a.length; j++) if (a[j].k < a[m].k) m = j
    sel.push({ i, m, before: [...a] })
    ;[a[i], a[m]] = [a[m], a[i]]
  }
  sel.push({ after: [...a] })
}
const unstable = sel[sel.length - 1].after
const jump = sel.find((s) => s.m !== undefined && s.before[s.i].t === '3a' && s.m - s.i > 1)

// Tone equal keys so the reader can follow them: the 3s blush, everything else plain.
const threes = (arr) => Object.fromEntries(arr.map((x, i) => [i, x.k === 3 ? 'blush' : 'stone']))
const row = (id, title, arr, at, extra = {}) => ({
  type: 'array', id, title, at, cells: show(arr), tones: threes(arr), ...extra,
})

// Decision tree for sorting three values a, b, c. Left child = "yes", right child = "no".
const leaf = (v) => ({ v })
const decision = (path = [], leaves = 'stone') => {
  // path: list of node keys (by v at depth) on the route taken, used to colour it
  const on = (id) => path.includes(id)
  const n = (id, v, children, isLeaf = false) => ({
    v, children, tone: on(id) ? (isLeaf ? 'mint' : 'accent') : isLeaf ? leaves : 'stone', edgeTone: on(id) ? 'accent' : undefined,
  })
  return {
    type: 'tree', id: 't', at: [0, 0], dx: 46, dy: 70,
    root: n('r', 'a<b', [
      n('L', 'b<c', [n('LL', 'abc', null, true), n('LR', 'a<c', [n('LRL', 'acb', null, true), n('LRR', 'cab', null, true)])]),
      n('R', 'a<c', [n('RL', 'bac', null, true), n('RR', 'b<c', [n('RRL', 'bca', null, true), n('RRR', 'cba', null, true)])]),
    ]),
  }
}

export default {
  panelTitle: 'Sorting facts',
  code: [
    '// stable: equal keys keep their input order',
    'if key(x) = key(y) and x came before y:',
    '    x still comes before y after sorting',
    '',
    '// a comparison sort only learns by asking',
    'is a[i] < a[j]?                // yes or no',
    'n! possible orders → need log₂(n!) answers',
    'log₂(n!) ≈ n log₂ n',
  ],
  steps: [
    {
      title: 'What stable means',
      tag: 'Concept',
      body: [
        'Sort **3a, 1, 2a, 3b, 2b** by number only. The letters just remember the original order: 3a came before 3b, and 2a before 2b.',
        'A sort is **stable** if equal keys come out in the same order they went in.',
      ],
      picture: 'Sorting a spreadsheet by city, and people in the same city stay in their old alphabetical order.',
      lines: [1, 2, 3],
      scene: [row('in', 'input', input, [0, 0])],
      panel: [
        { label: 'keys', sub: 'to sort by', value: '3 1 2 3 2' },
        { label: 'ties', sub: 'equal keys', value: '2s, 3s', hot: true },
      ],
    },
    {
      title: 'A stable result',
      tag: 'Stable',
      body: [
        `Insertion sort only moves a value past strictly bigger ones, so equal values never pass each other. Result: **${show(stable).join(', ')}**.`,
        '2a is still before 2b, and 3a still before 3b.',
      ],
      lines: [2, 3],
      scene: [row('in', 'input', input, [0, 0]), row('st', 'stable', stable, [-40, 150], { pointers: [{ i: 3, label: 'a first' }] })],
      panel: [
        { label: 'stable', sub: 'insertion sort', value: show(stable).join(' '), hot: true },
      ],
    },
    {
      title: 'A long-distance swap',
      tag: 'Swap',
      body: [
        `Selection sort finds the smallest remaining value and swaps it into place. On its third pass the slot to fill is index ${jump.i}, which holds **3a**, and the smallest value left is 2b at index ${jump.m}.`,
        'Swapping them throws 3a to the far end, straight over 3b.',
      ],
      lines: [1],
      scene: [row('in', 'select', jump.before, [0, 0], {
        tones: { ...threes(jump.before), [jump.i]: 'accent', [jump.m]: 'accent' },
        pointers: [{ i: jump.i, label: 'i' }, { i: jump.m, label: 'min' }],
        range: { from: jump.i, to: jump.m, label: 'swap' },
      })],
      panel: [
        { label: 'i', sub: 'slot to fill', value: jump.i },
        { label: 'min', sub: 'smallest left', value: jump.m, hot: true },
      ],
    },
    {
      title: 'Unstable outcome',
      tag: 'Unstable',
      body: [
        `Selection sort finishes with **${show(unstable).join(', ')}**: the numbers are sorted, but 3b now comes before 3a. Selection sort is **unstable**.`,
        'This matters when you sort by one field and then another, and radix sort depends on it completely. Insertion and merge sort are stable; selection, quick and heap sort are not.',
      ],
      lines: [2, 3],
      scene: [row('in', 'select', unstable, [0, 0], { tones: { ...threes(unstable), 3: 'accent', 4: 'accent' } }), row('st', 'stable', stable, [-40, 150])],
      panel: [
        { label: 'stable', sub: 'insertion', value: show(stable).slice(3).join(' ') },
        { label: 'unstable', sub: 'selection', value: show(unstable).slice(3).join(' '), hot: true },
      ],
    },
    {
      title: 'Sorting as twenty questions',
      tag: 'Limit',
      body: [
        'Now a different question: how fast can *any* sort be? A **comparison sort** only learns about the data by asking "is x < y?".',
        'For three values a, b, c, draw every possible run as a **decision tree**: each block is a question, left means yes, right means no, and each leaf is a final order.',
      ],
      lines: [5, 6],
      scene: [decision([], 'blush')],
      panel: [
        { label: 'values', sub: 'a, b, c', value: 3 },
        { label: 'leaves', sub: 'possible orders', value: 6, hot: true },
      ],
    },
    {
      title: 'One run is one path',
      tag: 'Example',
      body: [
        'Take a = 5, b = 3, c = 7. Is a < b? No, go right. Is a < c? Yes, go left. We land on **bac**: b < a < c.',
        'Every run of the algorithm traces one root-to-leaf path, so the worst-case number of comparisons is the **height** of the tree.',
      ],
      lines: [6],
      scene: [decision(['r', 'R', 'RL'])],
      panel: [
        { label: 'a<b?', sub: '5 < 3', value: 'no' },
        { label: 'a<c?', sub: '5 < 7', value: 'yes' },
        { label: 'order', sub: 'leaf reached', value: 'bac', hot: true },
      ],
    },
    {
      title: 'Counting the leaves',
      tag: 'Limit',
      body: [
        'The tree needs a leaf for every one of the **n!** orders, or some input would get the wrong answer. Three values give 3! = 6 leaves.',
        'A yes/no tree of height h has at most 2ʰ leaves. 2² = 4 is too few, so the height is at least **3**. The longest path here, a<b → a<c → b<c, has exactly 3 questions.',
      ],
      lines: [7],
      scene: [decision(['r', 'R', 'RR', 'RRL'], 'blush')],
      panel: [
        { label: 'n!', sub: 'leaves needed', value: 6 },
        { label: '2²', sub: 'too few', value: 4 },
        { label: 'height', sub: 'at least', value: 3, hot: true },
      ],
    },
    {
      title: 'The n log n wall',
      tag: 'Result',
      body: [
        'In general the height must be at least log₂(n!), which grows like **n log n**. So no comparison sort can beat O(n log n) in the worst case, and merge sort already matches it.',
        'The only way around the wall is to stop comparing: counting and radix sort read the digits of the keys directly.',
      ],
      lines: [7, 8],
      scene: [decision([], 'mint'), { type: 'tag', id: 'h', at: [0, 0], z: 16, text: 'height ≥ log₂ n!', tone: 'accent' }],
      panel: [
        { label: 'n = 3', sub: 'log₂ 6', value: '≈ 2.6' },
        { label: 'n = 1000', sub: 'log₂ n!', value: '≈ 8530' },
        { label: 'bound', sub: 'comparison sorts', value: 'Ω(n log n)', hot: true },
      ],
    },
  ],
}
