// Recursive lowest common ancestor of p = 0 and q = 5 in a plain binary tree.
//            6
//          /   \
//         2     8
//        / \   / \
//       0   4 7   9
//          / \
//         3   5
const shape = [6, [2, [0], [4, [3], [5]]], [8, [7], [9]]]

function build(spec, look) {
  if (!spec) return null
  const [v, l, r] = spec
  return {
    v, id: 'n' + v,
    tone: look.tones?.[v], tag: look.tags?.[v], tagTone: look.tagTones?.[v], edgeTone: look.edges?.[v],
    children: [build(l, look), build(r, look)],
  }
}
const tree = (look = {}) => ({ type: 'tree', id: 't', dx: 60, root: build(shape, look) })
// p and q stay blush unless a step says otherwise
const pq = { 0: 'blush', 5: 'blush' }

export default {
  panelTitle: 'Recursion',
  code: [
    'lca(node, p, q):',
    '    if node = null: return null',
    '    if node = p or node = q: return node',
    '    L ← lca(node.left, p, q)',
    '    R ← lca(node.right, p, q)',
    '    if L ≠ null and R ≠ null: return node',
    '    return L if L ≠ null else R',
  ],
  steps: [
    {
      title: 'Where do two paths meet?',
      tag: 'Concept',
      body: [
        'Pick two nodes, p = 0 and q = 5. Their **lowest common ancestor** (LCA) is the deepest node that has both of them somewhere beneath it.',
        'A node counts as its own ancestor, so if p sat inside q’s subtree, the answer would be q itself.',
      ],
      picture: 'Two cousins tracing their family lines upward until they reach the closest relative they share.',
      lines: [1],
      scene: [tree({ tones: pq, tags: { 0: 'p', 5: 'q' } })],
      panel: [
        { label: 'p', sub: 'first node', value: 0 },
        { label: 'q', sub: 'second node', value: 5 },
      ],
    },
    {
      title: 'The shared part of two paths',
      tag: 'Idea',
      body: [
        'From the root, 0 is reached by 6 → 2 → 0 and 5 by 6 → 2 → 4 → 5. Both paths share 6 and 2, then split.',
        'The last shared node, **2**, is the LCA. We could store both paths and compare them, but one recursive pass can do it without the extra lists.',
      ],
      lines: [1],
      scene: [tree({
        tones: { 6: 'blush', 2: 'blush', 0: 'accent', 4: 'accent', 5: 'accent' },
        tags: { 0: 'p', 5: 'q', 2: 'split' },
        tagTones: { 2: 'accent' },
        edges: { 2: 'accent', 0: 'accent', 4: 'accent', 5: 'accent' },
      })],
      panel: [
        { label: 'path to p', value: '6 2 0' },
        { label: 'path to q', value: '6 2 4 5' },
        { label: 'shared', sub: 'last one wins', value: '6 2', hot: true },
      ],
    },
    {
      title: 'Each call reports back',
      tag: 'Recurse',
      body: [
        'Each call answers one question about its subtree: did I find p, q, or both? It returns the node it found, or null.',
        'We start at 6 and go left to 2, then left again to 0. Node 0 **is p**, so that call returns 0 straight away without looking further down.',
      ],
      lines: [3, 4],
      scene: [tree({
        tones: { 6: 'blush', 2: 'blush', 0: 'mint', 5: 'blush' },
        tags: { 0: 'returns 0', 5: 'q' },
        edges: { 2: 'accent', 0: 'accent' },
      })],
      panel: [
        { label: 'lca(0)', sub: 'node = p', value: 0, hot: true },
        { label: 'waiting', sub: 'on the stack', value: '6, 2' },
      ],
    },
    {
      title: 'Search the right side of 2',
      tag: 'Recurse',
      body: [
        'Back at 2, we now explore its right subtree. Node 4 is neither p nor q, so it asks its own children.',
        'Leaf 3 is not a target and has no children, so it **returns null**. Leaf 5 is q, so it returns 5.',
      ],
      lines: [2, 3, 4, 5],
      scene: [tree({
        tones: { 6: 'blush', 2: 'blush', 4: 'blush', 0: 'mint', 3: 'dim', 5: 'mint' },
        tags: { 0: 'returns 0', 3: 'null', 5: 'returns 5' },
        tagTones: { 5: 'accent' },
        edges: { 2: 'accent', 4: 'accent', 5: 'accent' },
      })],
      panel: [
        { label: 'lca(3)', sub: 'nothing found', value: 'null' },
        { label: 'lca(5)', sub: 'node = q', value: 5, hot: true },
      ],
    },
    {
      title: 'Pass the find upward',
      tag: 'Return',
      body: [
        'Node 4 got L = null and R = 5. Only one side found something, so 4 simply **passes 5 up** to its parent.',
        'This is the key trick: a returned node means "a target lives down here", not "this is the answer".',
      ],
      lines: [7],
      scene: [tree({
        tones: { 6: 'blush', 2: 'blush', 4: 'accent', 0: 'mint', 3: 'dim', 5: 'mint' },
        tags: { 0: 'returns 0', 4: 'returns 5' },
        tagTones: { 4: 'accent' },
        edges: { 2: 'accent', 4: 'accent' },
      })],
      panel: [
        { label: 'L', sub: 'from 3', value: 'null' },
        { label: 'R', sub: 'from 5', value: 5 },
        { label: 'lca(4)', sub: 'pass it on', value: 5, hot: true },
      ],
    },
    {
      title: 'Both sides found something',
      tag: 'Found',
      body: [
        'Node 2 now has L = 0 from the left and R = 5 from the right. p and q sit in **different subtrees** of 2.',
        'No deeper node can hold both, so 2 is the lowest common ancestor. It returns itself.',
      ],
      lines: [6],
      scene: [tree({
        tones: { 6: 'blush', 2: 'mint', 4: 'blush', 3: 'dim', 0: 'blush', 5: 'dim' },
        tags: { 2: 'LCA', 0: 'L = 0', 4: 'R = 5' },
        tagTones: { 2: 'accent' },
        edges: { 0: 'accent', 4: 'accent' },
      })],
      panel: [
        { label: 'L', sub: 'left of 2', value: 0 },
        { label: 'R', sub: 'right of 2', value: 5 },
        { label: 'lca(2)', sub: 'both non-null', value: 2, hot: true },
      ],
    },
    {
      title: 'The root just forwards it',
      tag: 'Return',
      body: [
        'Back at the root 6, the left call returned 2. The right call searches 8, 7 and 9, finds neither target and **returns null**.',
        'So 6 forwards 2 unchanged, and that is the final answer.',
      ],
      lines: [5, 7],
      scene: [tree({
        tones: { 6: 'accent', 2: 'mint', 4: 'dim', 3: 'dim', 0: 'dim', 5: 'dim', 8: 'dark', 7: 'dark', 9: 'dark' },
        tags: { 2: 'returns 2', 8: 'null' },
        edges: { 2: 'accent' },
      })],
      panel: [
        { label: 'L', sub: 'left of 6', value: 2 },
        { label: 'R', sub: 'right of 6', value: 'null' },
        { label: 'lca(6)', sub: 'final', value: 2, hot: true },
      ],
    },
    {
      title: 'One pass, any binary tree',
      tag: 'Result',
      body: [
        'The LCA of 0 and 5 is **2**. The method never relies on values being ordered, so it works on any binary tree.',
        'Each node is visited at most once: **O(n)** time, and O(h) stack space for a tree of height h.',
      ],
      lines: [6, 7],
      scene: [tree({
        tones: { 2: 'mint', 0: 'blush', 5: 'blush' },
        tags: { 2: 'LCA', 0: 'p', 5: 'q' },
        tagTones: { 2: 'accent' },
        edges: { 0: 'accent', 4: 'accent', 5: 'accent' },
      })],
      panel: [
        { label: 'answer', sub: 'lca(0, 5)', value: 2, hot: true },
        { label: 'time', sub: 'each node once', value: 'O(n)' },
        { label: 'space', sub: 'call stack', value: 'O(h)' },
      ],
    },
  ],
}
