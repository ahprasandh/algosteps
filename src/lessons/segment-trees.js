// Segment tree over arr = [5, 2, 7, 1]: build, query sum(1..3), then set arr[2] = 4.
// Each node covers a range [lo, hi] and stores the sum of that range. Ids are the ranges.

// values: the array; look: { tones, tags, tagTones, edges } keyed by range key like '0-3'
function seg(values, look = {}, lo = 0, hi = values.length - 1) {
  const k = `${lo}-${hi}`
  let children = [null, null]
  let sum = values[lo]
  if (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    const l = seg(values, look, lo, mid), r = seg(values, look, mid + 1, hi)
    children = [l, r]
    sum = l.sum + r.sum
  }
  return {
    v: sum, sum, id: 's' + k, children,
    tone: look.tones?.[k], tag: look.tags?.[k], tagTone: look.tagTones?.[k], edgeTone: look.edges?.[k],
  }
}
const A = [5, 2, 7, 1]
const B = [5, 2, 4, 1]
const scene = (vals, look, arr = {}) => [
  { type: 'tree', id: 't', dx: 64, dy: 72, root: seg(vals, look) },
  { type: 'array', id: 'arr', at: [-110, 250], title: 'arr', cells: vals, ...arr },
]
const rangeTags = { '0-3': '[0,3]', '0-1': '[0,1]', '2-3': '[2,3]', '0-0': '[0]', '1-1': '[1]', '2-2': '[2]', '3-3': '[3]' }

export default {
  panelTitle: 'Segment tree',
  code: [
    'build(node, lo, hi):',
    '    if lo = hi: node.sum ← arr[lo]; return',
    '    build(node.left, lo, mid); build(node.right, mid + 1, hi)',
    '    node.sum ← node.left.sum + node.right.sum',
    'query(node, l, r):          // node covers [lo, hi]',
    '    if r < lo or hi < l: return 0              // no overlap',
    '    if l ≤ lo and hi ≤ r: return node.sum      // fully inside',
    '    return query(node.left, l, r) + query(node.right, l, r)',
    'update(i, x):',
    '    set leaf i to x, then recompute every ancestor’s sum',
  ],
  steps: [
    {
      title: 'Range sums that keep changing',
      tag: 'Problem',
      body: [
        'We want the sum of any slice of arr = [5, 2, 7, 1], and we also want to change values. Adding up a slice is O(n) each time; precomputed prefix sums break on every update.',
        'A **segment tree** handles both in O(log n).',
      ],
      picture: 'A company org chart where each manager already knows the total sales of their whole team.',
      lines: [1],
      scene: scene(A, { tones: { '0-0': 'blush', '1-1': 'blush', '2-2': 'blush', '3-3': 'blush' } }),
      panel: [
        { label: 'n', sub: 'array length', value: 4 },
        { label: 'slice sum', sub: 'by hand', value: 'O(n)' },
      ],
    },
    {
      title: 'Every node owns a range',
      tag: 'Concept',
      body: [
        'Each node covers a range of indices. The root covers [0,3]; each child takes one half of its parent’s range.',
        'The **leaves** cover single indices, so they hold the array values themselves: 5, 2, 7, 1.',
      ],
      lines: [1, 2, 3],
      scene: scene(A, { tones: { '0-0': 'blush', '1-1': 'blush', '2-2': 'blush', '3-3': 'blush' }, tags: rangeTags }),
      panel: [
        { label: 'root', value: '[0,3]' },
        { label: 'halves', value: '[0,1] [2,3]' },
        { label: 'leaves', value: 4, hot: true },
      ],
    },
    {
      title: 'Parents add their children',
      tag: 'Build',
      body: [
        'Each internal node stores the **sum** of its two children. Node [0,1] holds 5 + 2 = 7, and node [2,3] holds 7 + 1 = 8.',
        'Building goes bottom-up, so every child is ready before its parent needs it.',
      ],
      lines: [4],
      scene: scene(A, {
        tones: { '0-1': 'accent', '2-3': 'accent', '0-0': 'blush', '1-1': 'blush', '2-2': 'blush', '3-3': 'blush' },
        tags: { '0-1': '5+2', '2-3': '7+1' },
        tagTones: { '0-1': 'accent', '2-3': 'accent' },
      }),
      panel: [
        { label: '[0,1]', sub: '5 + 2', value: 7, hot: true },
        { label: '[2,3]', sub: '7 + 1', value: 8, hot: true },
      ],
    },
    {
      title: 'The root holds everything',
      tag: 'Build',
      body: [
        'The root is 7 + 8 = **15**, the sum of the whole array.',
        'Each of the 7 nodes was computed once, so building is O(n). The tree has about 2n nodes in total.',
      ],
      lines: [3, 4],
      scene: scene(A, {
        tones: { '0-3': 'accent', '0-1': 'dark', '2-3': 'dark' },
        tags: { '0-3': '7+8' },
        tagTones: { '0-3': 'accent' },
      }),
      panel: [
        { label: 'root', sub: 'sum of arr', value: 15, hot: true },
        { label: 'nodes', value: 7 },
      ],
    },
    {
      title: 'Query sum(1..3)',
      tag: 'Query',
      body: [
        'Ask for arr[1] + arr[2] + arr[3]. The root covers [0,3], which **partly overlaps** [1,3], so we cannot use its 15 directly.',
        'Partial overlap means: ask both children and add their answers.',
      ],
      lines: [5, 8],
      scene: scene(A, {
        tones: { '0-3': 'accent' },
        tags: { '0-3': 'partial' },
        tagTones: { '0-3': 'accent' },
        edges: { '0-1': 'accent', '2-3': 'accent' },
      }, { range: { from: 1, to: 3, label: 'query' } }),
      panel: [
        { label: 'l..r', sub: 'query range', value: '1..3' },
        { label: '[0,3]', sub: 'overlap', value: 'partial', hot: true },
      ],
    },
    {
      title: 'Take whole pieces',
      tag: 'Query',
      body: [
        'Node [2,3] lies **fully inside** the query, so we take its 8 and do not look below it.',
        'Node [0,1] is partial again. Its left child [0] is outside the query and returns 0; its right child [1] is inside and gives 2.',
      ],
      lines: [6, 7],
      scene: scene(A, {
        tones: { '0-3': 'blush', '0-1': 'blush', '2-3': 'mint', '1-1': 'mint', '0-0': 'dim', '2-2': 'dim', '3-3': 'dim' },
        tags: { '2-3': 'inside', '1-1': 'inside', '0-0': 'outside' },
        tagTones: { '2-3': 'accent', '1-1': 'accent' },
        edges: { '0-1': 'accent', '2-3': 'accent', '1-1': 'accent' },
      }, { range: { from: 1, to: 3, label: 'query' } }),
      panel: [
        { label: '[2,3]', sub: 'fully inside', value: 8, hot: true },
        { label: '[1]', sub: 'fully inside', value: 2, hot: true },
        { label: '[0]', sub: 'no overlap', value: 0 },
      ],
    },
    {
      title: 'Two pieces make the answer',
      tag: 'Query',
      body: [
        'sum(1..3) = 2 + 8 = **10**. Check: 2 + 7 + 1 = 10.',
        'Any range splits into at most about 2 nodes per level, so a query touches O(log n) nodes instead of every element.',
      ],
      lines: [7, 8],
      scene: scene(A, {
        tones: { '2-3': 'mint', '1-1': 'mint' },
        tags: { '2-3': 'take 8', '1-1': 'take 2' },
      }, { range: { from: 1, to: 3, label: '= 10', tone: 'blush' } }),
      panel: [
        { label: 'pieces', value: '[1] + [2,3]' },
        { label: 'sum(1..3)', value: 10, hot: true },
      ],
    },
    {
      title: 'Point update: fix one path',
      tag: 'Update',
      body: [
        'Set arr[2] = 4. Only the nodes whose range contains index 2 change: the leaf [2], then [2,3] becomes 4 + 1 = 5, then the root becomes 7 + 5 = **12**.',
        'That is one node per level, the path from the leaf to the root.',
      ],
      lines: [9, 10],
      scene: scene(B, {
        tones: { '2-2': 'accent', '2-3': 'accent', '0-3': 'accent' },
        tags: { '2-2': 'was 7', '2-3': 'was 8', '0-3': 'was 15' },
        tagTones: { '2-2': 'accent' },
        edges: { '2-3': 'accent', '2-2': 'accent' },
      }, { hot: [2] }),
      panel: [
        { label: 'arr[2]', sub: 'was 7', value: 4, hot: true },
        { label: '[2,3]', sub: '4 + 1', value: 5 },
        { label: 'root', sub: '7 + 5', value: 12 },
      ],
    },
    {
      title: 'Fast queries and fast updates',
      tag: 'Result',
      body: [
        'Querying sum(1..3) again now gives 2 + 5 = 7. Build is **O(n)**; each query and each point update is **O(log n)**.',
        'Swap the + for min, max or gcd and the same tree answers those range questions too.',
      ],
      lines: [5, 9],
      scene: scene(B, {
        tones: { '2-3': 'mint', '1-1': 'mint' },
        tags: { '2-3': 'take 5', '1-1': 'take 2' },
      }, { range: { from: 1, to: 3, label: '= 7', tone: 'blush' } }),
      panel: [
        { label: 'build', value: 'O(n)' },
        { label: 'query', value: 'O(log n)', hot: true },
        { label: 'update', value: 'O(log n)' },
      ],
    },
  ],
}
