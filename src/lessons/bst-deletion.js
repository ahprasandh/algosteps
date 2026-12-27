// Three deletion cases on one BST: leaf 1, one-child 6, two-children root 8.
//            8
//          /   \
//         3     12
//        / \    / \
//       1   6  10  14
//          /     \
//         4       11
// Each spec is [value, left, right, id?]; ids keep nodes gliding as the tree changes shape.
const S0 = [8, [3, [1], [6, [4]]], [12, [10, null, [11]], [14]], 'root']
const S1 = [8, [3, null, [6, [4]]], [12, [10, null, [11]], [14]], 'root'] // 1 removed
const S2 = [8, [3, null, [4]], [12, [10, null, [11]], [14]], 'root'] // 6 spliced out
const S3 = [10, [3, null, [4]], [12, [10, null, [11]], [14]], 'root'] // successor copied up
const S4 = [10, [3, null, [4]], [12, [11], [14]], 'root'] // old 10 spliced out

function build(spec, look) {
  if (!spec) return null
  const [v, l, r, id] = spec
  const key = id || 'n' + v
  return {
    v, id: key,
    tone: look.tones?.[key], tag: look.tags?.[key], tagTone: look.tagTones?.[key], edgeTone: look.edges?.[key],
    children: [build(l, look), build(r, look)],
  }
}
const tree = (spec, look = {}) => ({ type: 'tree', id: 't', dx: 58, root: build(spec, look) })

export default {
  panelTitle: 'Delete',
  code: [
    'delete(node, x):',
    '    if node = null: return null',
    '    if x < node.value: node.left ← delete(node.left, x)',
    '    else if x > node.value: node.right ← delete(node.right, x)',
    '    else:',
    '        if node.left = null: return node.right   // 0 or 1 child',
    '        if node.right = null: return node.left',
    '        s ← leftmost node of node.right        // successor',
    '        node.value ← s.value',
    '        node.right ← delete(node.right, s.value)',
    '    return node',
  ],
  steps: [
    {
      title: 'Removing without breaking order',
      tag: 'Concept',
      body: [
        'Deleting from a BST has one hard constraint: afterwards, smaller values must still sit to the left and larger ones to the right.',
        'How much work that takes depends on how many **children** the doomed node has: zero, one or two. We will delete 1, then 6, then 8.',
      ],
      picture: 'Pulling a card out of a sorted hand: sometimes it slides out, sometimes a neighbour has to fill the gap.',
      lines: [1],
      scene: [tree(S0)],
      panel: [
        { label: 'nodes', value: 9 },
        { label: 'to delete', value: '1, 6, 8', hot: true },
      ],
    },
    {
      title: 'Case 1: a leaf',
      tag: 'Leaf',
      body: [
        'Search finds 1 by going left from 8 and left from 3. It has no children, so nothing below depends on it.',
        'Its parent’s link is simply set to **null**.',
      ],
      lines: [3, 6],
      scene: [tree(S0, {
        tones: { root: 'blush', n3: 'blush', n1: 'accent' },
        tags: { n1: 'leaf' },
        tagTones: { n1: 'accent' },
        edges: { n3: 'accent', n1: 'accent' },
      })],
      panel: [
        { label: 'x', sub: 'deleting', value: 1, hot: true },
        { label: 'children', value: 0 },
      ],
    },
    {
      title: 'The leaf is gone',
      tag: 'Leaf',
      body: [
        '3.left is now null. No other node moved, and the ordering rule still holds everywhere.',
        'Leaf removal is the easy case: just cut the link.',
      ],
      lines: [6],
      scene: [tree(S1, { tones: { n3: 'blush' }, tags: { n3: 'left = null' } })],
      panel: [{ label: '3.left', value: 'null', hot: true }, { label: 'nodes', value: 8 }],
    },
    {
      title: 'Case 2: one child',
      tag: 'One child',
      body: [
        'Next, delete 6. It has exactly **one child**, 4, and nothing on its right.',
        'Every value under 6 is already greater than 3 (it lives in 3’s right subtree), so the child can take 6’s place directly.',
      ],
      lines: [4, 7],
      scene: [tree(S1, {
        tones: { n6: 'accent', n4: 'blush', n3: 'blush' },
        tags: { n6: 'delete', n4: 'only child' },
        tagTones: { n6: 'accent' },
        edges: { n6: 'accent', n4: 'accent' },
      })],
      panel: [
        { label: 'x', sub: 'deleting', value: 6, hot: true },
        { label: 'children', value: 1 },
        { label: 'child', value: 4 },
      ],
    },
    {
      title: 'Splice the child up',
      tag: 'One child',
      body: [
        'The call for 6 returns its child 4, and 3 stores that as its new right link. 6 is **spliced out**, like removing a link from a chain.',
        'Any subtree below 4 would have come along unchanged.',
      ],
      lines: [7],
      scene: [tree(S2, { tones: { n4: 'accent', n3: 'blush' }, tags: { n4: 'moved up' }, tagTones: { n4: 'accent' }, edges: { n4: 'accent' } })],
      panel: [{ label: '3.right', value: 4, hot: true }, { label: 'nodes', value: 7 }],
    },
    {
      title: 'Case 3: two children',
      tag: 'Two children',
      body: [
        'Now delete the root 8. Both sides are full, so no single child can just move up.',
        'Instead we find its **in-order successor**: the smallest value larger than 8. Step right once to 12, then go left as far as possible: 10.',
      ],
      lines: [8],
      scene: [tree(S2, {
        tones: { root: 'accent', n12: 'blush', n10: 'mint' },
        tags: { root: 'delete', n12: 'step right', n10: 'successor' },
        tagTones: { root: 'accent' },
        edges: { n12: 'accent', n10: 'accent' },
      })],
      panel: [
        { label: 'x', sub: 'deleting', value: 8 },
        { label: 'children', value: 2 },
        { label: 's', sub: 'leftmost of right', value: 10, hot: true },
      ],
    },
    {
      title: 'Copy the successor up',
      tag: 'Two children',
      body: [
        'Write 10 into the root. Everything on the left is still below 10, and everything else on the right is above it, so the rule still holds.',
        'But now 10 appears **twice**. The old copy must go.',
      ],
      lines: [9],
      scene: [tree(S3, {
        tones: { root: 'accent', n10: 'dim' },
        tags: { root: 'now 10', n10: 'old copy' },
        tagTones: { root: 'accent' },
      })],
      panel: [
        { label: 'root', sub: 'was 8', value: 10, hot: true },
        { label: 'duplicate', sub: 'under 12', value: 10 },
      ],
    },
    {
      title: 'Delete the old copy',
      tag: 'Two children',
      body: [
        'The successor is the leftmost node, so it never has a left child. Removing it is always case 1 or 2.',
        'Here the old 10 has one child, 11, which is **spliced up** to become 12’s left child.',
      ],
      lines: [10],
      scene: [tree(S4, {
        tones: { root: 'blush', n11: 'accent', n12: 'blush' },
        tags: { n11: 'moved up' },
        tagTones: { n11: 'accent' },
        edges: { n11: 'accent' },
      })],
      panel: [
        { label: '12.left', sub: 'was 10', value: 11, hot: true },
        { label: 'nodes', value: 6 },
      ],
    },
    {
      title: 'Still a valid BST',
      tag: 'Result',
      body: [
        'In-order now reads 3 4 10 11 12 14: still sorted. Each case walks down one path, so delete costs **O(h)**.',
        'That is O(log n) on a balanced tree and O(n) on a skewed one.',
      ],
      lines: [11],
      scene: [
        tree(S4),
        { type: 'array', id: 'io', at: [-150, 230], title: 'in-order', cells: [3, 4, 10, 11, 12, 14], index: false, tone: 'blush' },
      ],
      panel: [
        { label: 'leaf', value: 'cut link' },
        { label: 'one child', value: 'splice' },
        { label: 'two', value: 'successor' },
        { label: 'time', value: 'O(h)', hot: true },
      ],
    },
  ],
}
