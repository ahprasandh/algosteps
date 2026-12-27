// Binary tree vocabulary on one small tree:
//         8
//       /   \
//      3     10
//     / \      \
//    1   6      14
//       /
//      4
const shape = [8, [3, [1], [6, [4]]], [10, null, [14]]]

// Build the nested tree with stable ids (the value) and per-value tones / tags / edge tones.
function build(spec, look = {}) {
  if (!spec) return null
  const [v, l, r] = spec
  return {
    v, id: 'n' + v,
    tone: look.tones?.[v], tag: look.tags?.[v], tagTone: look.tagTones?.[v], edgeTone: look.edges?.[v],
    children: [build(l, look), build(r, look)],
  }
}
const tree = (look) => ({ type: 'tree', id: 't', dx: 66, root: build(shape, look) })

export default {
  panelTitle: 'Tree facts',
  code: [
    'node: { value, left, right }',
    'isLeaf(node):',
    '    return node.left = null and node.right = null',
    'depth(node) = edges from the root down to node',
    'height(node):',
    '    if node = null: return −1',
    '    return 1 + max(height(node.left),',
    '                   height(node.right))',
  ],
  steps: [
    {
      title: 'Nodes that branch',
      tag: 'Concept',
      body: [
        'A **binary tree** is a set of nodes where each node holds a value and points to at most two others: a left child and a right child.',
        'Our example has seven nodes. Links only go downward, and no node is reachable by two different routes.',
      ],
      picture: 'A family tree drawn upside down, where every parent has at most two kids.',
      lines: [1],
      scene: [tree()],
      panel: [
        { label: 'nodes', sub: 'values stored', value: 7 },
        { label: 'edges', sub: 'always nodes − 1', value: 6 },
      ],
    },
    {
      title: 'The root is the entry point',
      tag: 'Root',
      body: [
        'The one node with no parent is the **root**. Here it is 8.',
        'A program holds only a pointer to the root. Every other node is found by following left and right links from there.',
      ],
      lines: [1],
      scene: [tree({ tones: { 8: 'accent' }, tags: { 8: 'root' } })],
      panel: [{ label: 'root', sub: 'no parent', value: 8, hot: true }],
    },
    {
      title: 'Parents and children',
      tag: 'Concept',
      body: [
        'Node 3 is the **parent** of 1 and 6. 1 is its left child, 6 its right child.',
        'Each child has exactly one parent. A node may have zero, one or two children: 10 has only a right child, 14.',
      ],
      lines: [1],
      scene: [tree({
        tones: { 3: 'accent', 1: 'blush', 6: 'blush' },
        tags: { 3: 'parent', 1: 'left', 6: 'right' },
        edges: { 1: 'accent', 6: 'accent' },
      })],
      panel: [
        { label: '3.left', sub: 'left child', value: 1 },
        { label: '3.right', sub: 'right child', value: 6, hot: true },
        { label: '10.left', sub: 'missing', value: 'null' },
      ],
    },
    {
      title: 'Leaves have no children',
      tag: 'Leaves',
      body: [
        'A node with both links empty is a **leaf**. This tree has three: 1, 4 and 14.',
        'Every other node is an internal node. Leaves are where every downward walk ends.',
      ],
      lines: [2, 3],
      scene: [tree({
        tones: { 1: 'mint', 4: 'mint', 14: 'mint' },
        tags: { 1: 'leaf', 4: 'leaf', 14: 'leaf' },
      })],
      panel: [
        { label: 'leaves', sub: '1, 4, 14', value: 3, hot: true },
        { label: 'internal', sub: '8, 3, 6, 10', value: 4 },
      ],
    },
    {
      title: 'Depth counts edges down',
      tag: 'Depth',
      body: [
        'The **depth** of a node is how many edges you cross walking from the root to it.',
        'To reach 4 we go 8 → 3 → 6 → 4: three edges, so 4 sits at depth 3. The root itself has depth 0.',
      ],
      lines: [4],
      scene: [tree({
        tones: { 8: 'blush', 3: 'blush', 6: 'blush', 4: 'accent' },
        tags: { 8: 'd=0', 3: 'd=1', 6: 'd=2', 4: 'd=3' },
        tagTones: { 4: 'accent' },
        edges: { 3: 'accent', 6: 'accent', 4: 'accent' },
      })],
      panel: [
        { label: 'path', sub: 'root to 4', value: '8→3→6→4' },
        { label: 'depth(4)', sub: 'edges crossed', value: 3, hot: true },
      ],
    },
    {
      title: 'Height looks down',
      tag: 'Height',
      body: [
        'The **height** of a node is the length of the longest path from it down to a leaf. Leaves have height 0.',
        'Node 10 has height 1 (just 10 → 14). Node 3 has height 2 because of 3 → 6 → 4.',
      ],
      lines: [5, 6, 7, 8],
      scene: [tree({
        tones: { 6: 'blush', 10: 'blush', 3: 'accent' },
        tags: { 1: 'h=0', 4: 'h=0', 14: 'h=0', 6: 'h=1', 10: 'h=1', 3: 'h=2' },
        tagTones: { 3: 'accent' },
        edges: { 6: 'accent', 4: 'accent' },
      })],
      panel: [
        { label: 'height(6)', sub: '1 + max(0, −1)', value: 1 },
        { label: 'height(10)', sub: '1 + max(−1, 0)', value: 1 },
        { label: 'height(3)', sub: '1 + max(0, 1)', value: 2, hot: true },
      ],
    },
    {
      title: 'The height of the tree',
      tag: 'Height',
      body: [
        'The tree’s height is the root’s height: 1 + max(2, 1) = **3**. It always equals the deepest depth, here node 4.',
        'An empty subtree counts as −1, which is what makes a leaf come out as 1 + max(−1, −1) = 0.',
      ],
      lines: [6, 7, 8],
      scene: [tree({
        tones: { 8: 'accent', 3: 'blush', 6: 'blush', 4: 'blush' },
        tags: { 8: 'h=3', 3: 'h=2', 10: 'h=1' },
        tagTones: { 8: 'accent' },
        edges: { 3: 'accent', 6: 'accent', 4: 'accent' },
      })],
      panel: [
        { label: 'height(3)', sub: 'left subtree', value: 2 },
        { label: 'height(10)', sub: 'right subtree', value: 1 },
        { label: 'height(8)', sub: '1 + max(2, 1)', value: 3, hot: true },
      ],
    },
    {
      title: 'Every child roots a subtree',
      tag: 'Result',
      body: [
        'Node 3 together with everything below it is a complete binary tree of its own: the **left subtree** of 8. That is why tree code is so often recursive.',
        'Computing height touches each node once, so it is **O(n)** time and O(h) stack space, where h is the height.',
      ],
      lines: [7, 8],
      scene: [tree({
        tones: { 3: 'blush', 1: 'blush', 6: 'blush', 4: 'blush', 10: 'dark', 14: 'dark', 8: 'accent' },
        tags: { 3: 'left sub', 10: 'right sub' },
      })],
      panel: [
        { label: 'left size', sub: '3, 1, 6, 4', value: 4 },
        { label: 'right size', sub: '10, 14', value: 2 },
        { label: 'time', sub: 'visit each node once', value: 'O(n)', hot: true },
      ],
    },
  ],
}
