// Inserting 1..6 in order: a plain BST becomes a chain; AVL-style rotations keep it bushy.
// Specs are [value, left, right]; node ids are the values so rotations glide.
const chain = [1, null, [2, null, [3, null, [4, null, [5, null, [6]]]]]]
const goal = [4, [2, [1], [3]], [5, null, [6]]]
const A3 = [1, null, [2, null, [3]]] // after 1, 2, 3
const B3 = [2, [1], [3]] // rotated at 1
const A5 = [2, [1], [3, null, [4, null, [5]]]] // after 4, 5
const B5 = [2, [1], [4, [3], [5]]] // rotated at 3
const A6 = [2, [1], [4, [3], [5, null, [6]]]] // after 6
const B6 = goal // rotated at 2

function build(spec, look, pre) {
  if (!spec) return null
  const [v, l, r] = spec
  return {
    v, id: pre + v,
    tone: look.tones?.[v], tag: look.tags?.[v], tagTone: look.tagTones?.[v], edgeTone: look.edges?.[v],
    children: [build(l, look, pre), build(r, look, pre)],
  }
}
const tree = (spec, look = {}, extra = {}) => ({ type: 'tree', id: 't', dx: 56, root: build(spec, look, 'n'), ...extra })

export default {
  panelTitle: 'Balance',
  code: [
    'balance(n) = height(n.left) − height(n.right)',
    'rotateLeft(x):',
    '    y ← x.right',
    '    x.right ← y.left       // inner subtree changes sides',
    '    y.left ← x',
    '    update heights of x, then y',
    '    return y               // new root of this subtree',
    'insert(n, key):           // plain BST insert, then on the way up:',
    '    if balance(n) < −1: rotateLeft(n)',
    '    if balance(n) > 1: rotateRight(n)',
    '    // zig-zag shape: rotate the child first, then n',
  ],
  steps: [
    {
      title: 'Sorted input makes a chain',
      tag: 'Problem',
      body: [
        'Insert 1, 2, 3, 4, 5, 6 into a plain BST in that order. Each new key is larger than everything before it, so it always goes right.',
        'The result is a **skewed** tree: really a linked list. Finding 6 means visiting all six nodes.',
      ],
      picture: 'A single queue at a supermarket, when six tills could each take a short line.',
      lines: [8],
      scene: [tree(chain, { tones: { 6: 'accent' }, tags: { 1: 'h=5', 6: 'search 6' }, tagTones: { 6: 'accent' } })],
      panel: [
        { label: 'nodes', value: 6 },
        { label: 'height', sub: 'one per node', value: 5, hot: true },
      ],
    },
    {
      title: 'Same keys, better shape',
      tag: 'Goal',
      body: [
        'The same six keys can be arranged with height 2 instead of 5. Then any search takes at most **3 comparisons**.',
        'A **balanced tree** keeps its height near log₂ n after every insert or delete, so this good shape never decays.',
      ],
      lines: [1],
      scene: [tree(goal, { tones: { 4: 'blush', 2: 'blush', 5: 'blush' }, tags: { 4: 'h=2' } })],
      panel: [
        { label: 'skewed', value: 'h = 5' },
        { label: 'balanced', value: 'h = 2', hot: true },
      ],
    },
    {
      title: 'Measure the lean',
      tag: 'Balance',
      body: [
        'Let’s redo the inserts, AVL style. Each node tracks its **balance factor**: left height minus right height. An empty side counts as −1.',
        'After 1, 2, 3 the root 1 has nothing on its left and two levels on its right: −1 − 1 = −2. Outside −1…1 means fix it.',
      ],
      lines: [1, 9],
      scene: [tree(A3, {
        tones: { 1: 'accent' },
        tags: { 1: 'bf −2', 2: 'bf −1', 3: 'bf 0' },
        tagTones: { 1: 'accent' },
      })],
      panel: [
        { label: 'inserted', value: '1 2 3' },
        { label: 'bf(1)', sub: 'too right-heavy', value: -2, hot: true },
      ],
    },
    {
      title: 'Rotate left',
      tag: 'Rotate',
      body: [
        'A **left rotation** at 1 lifts its right child 2 into its place and drops 1 down to be 2’s left child.',
        'In-order is still 1 2 3, so the BST rule holds. Only a few pointers changed: O(1) work, and the height fell from 2 to 1.',
      ],
      lines: [2, 3, 4, 5, 6, 7],
      scene: [tree(B3, {
        tones: { 2: 'accent', 1: 'blush' },
        tags: { 2: 'new root', 1: 'bf 0' },
        tagTones: { 2: 'accent' },
        edges: { 1: 'accent' },
      })],
      panel: [
        { label: 'x', sub: 'went down', value: 1 },
        { label: 'y', sub: 'came up', value: 2, hot: true },
        { label: 'height', value: 1 },
      ],
    },
    {
      title: 'Insert 4 and 5',
      tag: 'Balance',
      body: [
        'Adding 4 leaves every factor in range. Adding 5 does not: node 3 now reads −2, and so does the root 2.',
        'We repair the **lowest** unbalanced node first, which is 3. Fixing it shortens that branch, which also repairs 2.',
      ],
      lines: [8, 9],
      scene: [tree(A5, {
        tones: { 3: 'accent', 2: 'blush', 5: 'blush' },
        tags: { 3: 'bf −2', 2: 'bf −2', 4: 'bf −1' },
        tagTones: { 3: 'accent' },
      })],
      panel: [
        { label: 'inserted', value: '4, 5' },
        { label: 'bf(3)', sub: 'lowest bad node', value: -2, hot: true },
        { label: 'bf(2)', value: -2 },
      ],
    },
    {
      title: 'Rotate at 3',
      tag: 'Rotate',
      body: [
        'Rotate left at 3: 4 moves up, 3 becomes its left child, 5 stays on its right.',
        'Now every factor is back in range. The **root’s** factor went from −2 to −1 without being touched directly.',
      ],
      lines: [2, 3, 4, 5, 6, 7],
      scene: [tree(B5, {
        tones: { 4: 'accent', 3: 'blush' },
        tags: { 4: 'bf 0', 2: 'bf −1' },
        tagTones: { 4: 'accent' },
        edges: { 4: 'accent', 3: 'accent' },
      })],
      panel: [
        { label: 'bf(4)', value: 0, hot: true },
        { label: 'bf(2)', sub: 'fixed too', value: -1 },
      ],
    },
    {
      title: 'Insert 6: root tips over',
      tag: 'Balance',
      body: [
        '6 goes below 5. Now the root 2 has height 0 on its left but height 2 on its right: **bf −2** at the root.',
        'Nodes 4 and 5 are still within range, so the root is the one to rotate.',
      ],
      lines: [8, 9],
      scene: [tree(A6, {
        tones: { 2: 'accent', 6: 'blush' },
        tags: { 2: 'bf −2', 4: 'bf −1', 5: 'bf −1' },
        tagTones: { 2: 'accent' },
      })],
      panel: [
        { label: 'inserted', value: 6 },
        { label: 'bf(2)', sub: 'root', value: -2, hot: true },
      ],
    },
    {
      title: 'The middle subtree switches sides',
      tag: 'Rotate',
      body: [
        'Rotate left at 2: 4 becomes the root and 2 drops to its left. 4 already had a left child, 3, so 3 **moves across** to become 2’s right child.',
        'That works because 3 is bigger than 2 and smaller than 4, so it is in order in either spot. This is line 4 of the rotation.',
      ],
      lines: [3, 4, 5],
      scene: [tree(B6, {
        tones: { 4: 'accent', 2: 'blush', 3: 'mint' },
        tags: { 4: 'new root', 3: 'moved' },
        tagTones: { 4: 'accent' },
        edges: { 2: 'accent', 3: 'accent' },
      })],
      panel: [
        { label: 'x', sub: 'went down', value: 2 },
        { label: 'y', sub: 'came up', value: 4, hot: true },
        { label: 'x.right', sub: 'was y.left', value: 3 },
      ],
    },
    {
      title: 'Height stays logarithmic',
      tag: 'Result',
      body: [
        'Six sorted inserts gave height **2**, not 5. AVL trees guarantee a height of about 1.44 log₂ n, so search, insert and delete are all **O(log n)**.',
        'Each rotation is O(1). A zig-zag shape (right child leaning left) needs two: rotate the child right, then the node left.',
      ],
      lines: [9, 10, 11],
      scene: [tree(B6, { tones: { 4: 'dark', 2: 'dark', 5: 'dark' }, tags: { 4: 'h=2' } })],
      panel: [
        { label: 'height', sub: 'was 5', value: 2, hot: true },
        { label: 'rotations', value: 3 },
        { label: 'ops', value: 'O(log n)' },
      ],
    },
  ],
}
