// BST ordering, a search for 7 and an insert of 5.
//          8
//        /   \
//       3     10
//      / \      \
//     1   6      14
//        / \
//       4   7
const base = [8, [3, [1], [6, [4], [7]]], [10, null, [14]]]
// same tree once 5 hangs off the right of 4
const after = [8, [3, [1], [6, [4, null, [5]], [7]]], [10, null, [14]]]
// 5 shown as an empty slot where it is about to land
const slot = [8, [3, [1], [6, [4, null, ['5']], [7]]], [10, null, [14]]]

function build(spec, look) {
  if (!spec) return null
  const [v, l, r] = spec
  const ghost = typeof v === 'string'
  return {
    v: ghost ? '' : v, id: 'n' + v,
    tone: ghost ? 'ghost' : look.tones?.[v], tag: look.tags?.[v], tagTone: look.tagTones?.[v],
    edgeTone: ghost ? 'ghost' : look.edges?.[v],
    children: [build(l, look), build(r, look)],
  }
}
const tree = (shape, look = {}) => ({ type: 'tree', id: 't', dx: 58, root: build(shape, look) })

export default {
  panelTitle: 'BST',
  code: [
    'search(node, x):',
    '    while node ≠ null:',
    '        if x = node.value: return node',
    '        if x < node.value: node ← node.left',
    '        else: node ← node.right',
    '    return null',
    'insert(node, x):',
    '    if node = null: return new Node(x)',
    '    if x < node.value: node.left ← insert(node.left, x)',
    '    else: node.right ← insert(node.right, x)',
    '    return node',
  ],
  steps: [
    {
      title: 'A tree with a sorting rule',
      tag: 'Concept',
      body: [
        'A **binary search tree** (BST) is a binary tree with one extra promise: everything in a node’s left subtree is smaller than it, and everything in its right subtree is larger.',
        'The promise holds at every node, not just the root.',
      ],
      picture: 'A guessing game where every answer is “lower” or “higher”, so each guess throws away a whole side.',
      lines: [1],
      scene: [tree(base)],
      panel: [
        { label: 'nodes', value: 8 },
        { label: 'root', value: 8 },
      ],
    },
    {
      title: 'Smaller left, larger right',
      tag: 'Rule',
      body: [
        'At the root 8, the left subtree holds 1, 3, 4, 6 and 7: all **less than 8**. The right subtree holds 10 and 14: all greater.',
        'Zoom in on 6 and the same is true: 4 on its left, 7 on its right.',
      ],
      lines: [1],
      scene: [tree(base, {
        tones: { 8: 'accent', 3: 'blush', 1: 'blush', 6: 'blush', 4: 'blush', 7: 'blush', 10: 'dark', 14: 'dark' },
        tags: { 3: '< 8', 10: '> 8' },
      })],
      panel: [
        { label: 'left of 8', sub: '1 3 4 6 7', value: '< 8' },
        { label: 'right of 8', sub: '10 14', value: '> 8', hot: true },
      ],
    },
    {
      title: 'Search: compare at the root',
      tag: 'Search',
      body: [
        'To look for 7, start at the root. 7 is less than 8, so if 7 exists it must be on the left.',
        'The entire right subtree is skipped **without looking at it**.',
      ],
      lines: [2, 4],
      scene: [tree(base, {
        tones: { 8: 'accent', 10: 'dim', 14: 'dim' },
        tags: { 8: '7 < 8' },
        tagTones: { 8: 'accent' },
        edges: { 3: 'accent' },
      })],
      panel: [
        { label: 'x', sub: 'looking for', value: 7 },
        { label: 'node', sub: 'compare', value: 8, hot: true },
      ],
    },
    {
      title: 'Search: keep halving',
      tag: 'Search',
      body: [
        'At 3: 7 is larger, so go right. At 6: 7 is larger again, so go right.',
        'Every comparison moves **one level down** and discards the other side.',
      ],
      lines: [4, 5],
      scene: [tree(base, {
        tones: { 8: 'blush', 3: 'blush', 6: 'accent', 10: 'dim', 14: 'dim', 1: 'dim', 4: 'dim' },
        tags: { 3: '7 > 3', 6: '7 > 6' },
        tagTones: { 6: 'accent' },
        edges: { 3: 'accent', 6: 'accent', 7: 'accent' },
      })],
      panel: [
        { label: 'path', value: '8 → 3 → 6' },
        { label: 'node', sub: 'compare', value: 6, hot: true },
      ],
    },
    {
      title: 'Found after 4 comparisons',
      tag: 'Found',
      body: [
        'The next node is 7: a match. We compared against 8, 3, 6 and 7, one node per level.',
        'Search cost depends on the **height** of the tree, not on how many nodes it holds.',
      ],
      lines: [3],
      scene: [tree(base, {
        tones: { 8: 'blush', 3: 'blush', 6: 'blush', 7: 'mint', 10: 'dim', 14: 'dim', 1: 'dim', 4: 'dim' },
        tags: { 7: 'found' },
        tagTones: { 7: 'accent' },
        edges: { 3: 'accent', 6: 'accent', 7: 'accent' },
      })],
      panel: [
        { label: 'comparisons', value: 4, hot: true },
        { label: 'height', sub: 'levels − 1', value: 3 },
      ],
    },
    {
      title: 'Insert: search for the gap',
      tag: 'Insert',
      body: [
        'To insert 5, search for it as if it were already there: 5 < 8 left, 5 > 3 right, 5 < 6 left, 5 > 4 right.',
        'The right link of 4 is **empty**. That gap is the only place 5 can go without breaking the rule.',
      ],
      lines: [8, 9, 10],
      scene: [tree(slot, {
        tones: { 8: 'blush', 3: 'blush', 6: 'blush', 4: 'accent' },
        tags: { 4: '5 > 4', 5: 'empty' },
        tagTones: { 4: 'accent' },
        edges: { 3: 'accent', 6: 'accent', 4: 'accent' },
      })],
      panel: [
        { label: 'x', sub: 'inserting', value: 5 },
        { label: 'path', value: '8 3 6 4', hot: true },
        { label: '4.right', value: 'null' },
      ],
    },
    {
      title: 'New values become leaves',
      tag: 'Insert',
      body: [
        '5 is attached as the right child of 4. Nothing else moves: a BST insert always adds a **new leaf**.',
        'The same walk that searches is the walk that inserts, so insert also costs one step per level.',
      ],
      lines: [8, 10, 11],
      scene: [tree(after, {
        tones: { 5: 'accent', 4: 'blush' },
        tags: { 5: 'new' },
        tagTones: { 5: 'accent' },
        edges: { 5: 'accent' },
      })],
      panel: [
        { label: '4.right', value: 5, hot: true },
        { label: 'nodes', value: 9 },
      ],
    },
    {
      title: 'Sorted order for free',
      tag: 'Result',
      body: [
        'Reading the tree in-order gives 1 3 4 5 6 7 8 10 14: already **sorted**.',
        'Search and insert cost O(h). A bushy tree has h ≈ log n, but a tree built from sorted input becomes a chain with h = n, which is why balancing matters.',
      ],
      lines: [1, 7],
      scene: [
        tree(after),
        { type: 'array', id: 'sorted', at: [-180, 260], title: 'in-order', cells: [1, 3, 4, 5, 6, 7, 8, 10, 14], index: false, tone: 'blush' },
      ],
      panel: [
        { label: 'search', sub: 'h = height', value: 'O(h)', hot: true },
        { label: 'balanced', value: 'O(log n)' },
        { label: 'worst', sub: 'a chain', value: 'O(n)' },
      ],
    },
  ],
}
