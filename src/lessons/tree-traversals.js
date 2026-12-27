// Four ways to walk the same 7-node tree, with the output filling up underneath.
//          4
//        /   \
//       2     6
//      / \   / \
//     1   3 5   7
const shape = [4, [2, [1], [3]], [6, [5], [7]]]

const PRE = [4, 2, 1, 3, 6, 5, 7]
const IN = [1, 2, 3, 4, 5, 6, 7]
const POST = [1, 3, 2, 5, 7, 6, 4]
const LEVEL = [4, 2, 6, 1, 3, 5, 7]

function build(spec, look) {
  if (!spec) return null
  const [v, l, r] = spec
  return { v, id: 'n' + v, tone: look.tones[v], tag: look.tags[v], tagTone: look.tagTones[v], children: [build(l, look), build(r, look)] }
}

// order: the full visit order; k: how many have been visited so far.
// Visited nodes turn dark and get their visit number; the latest one is coral.
function frame(order, k, label, extra = []) {
  const look = { tones: {}, tags: {}, tagTones: {} }
  order.slice(0, k).forEach((v, i) => {
    const last = i === k - 1 && k < order.length
    look.tones[v] = last ? 'accent' : 'dark'
    look.tags[v] = '#' + (i + 1)
    if (last) look.tagTones[v] = 'accent'
  })
  const cells = order.map((v, i) => (i < k ? v : { v: '', tone: 'ghost' }))
  return [
    { type: 'tree', id: 't', dx: 62, root: build(shape, look) },
    { type: 'array', id: 'out', at: [-150, 190], title: label, cells, hot: k < order.length && k > 0 ? [k - 1] : [] },
    ...extra,
  ]
}

export default {
  panelTitle: 'Walk',
  code: [
    'preorder(node):',
    '    if node = null: return',
    '    visit(node)            // in-order: visit between,',
    '    preorder(node.left)    // post-order: visit last',
    '    preorder(node.right)',
    'levelOrder(root):',
    '    queue ← [root]',
    '    while queue is not empty:',
    '        node ← dequeue(queue)',
    '        visit(node)',
    '        enqueue node.left, node.right (if present)',
  ],
  steps: [
    {
      title: 'Visit every node once',
      tag: 'Concept',
      body: [
        'A **traversal** visits each node of a tree exactly once. With a list there is only one natural order; a tree branches, so we must choose.',
        'We will walk this 7-node tree four different ways and write each node into the output row as we visit it.',
      ],
      picture: 'Touring a building: you can do each floor before going up, or follow one staircase to the top first.',
      lines: [1],
      scene: frame(PRE, 0, 'output'),
      panel: [
        { label: 'nodes', sub: 'to visit', value: 7 },
        { label: 'visited', sub: 'so far', value: 0 },
      ],
    },
    {
      title: 'Pre-order: node first',
      tag: 'Pre-order',
      body: [
        '**Pre-order** visits the node, then its whole left subtree, then its whole right subtree.',
        'Start at 4, write it down, go left to 2, write it, go left to 1, write it. 1 has no children, so we return to 2 and head right.',
      ],
      lines: [3, 4],
      scene: frame(PRE, 3, 'pre'),
      panel: [
        { label: 'visited', sub: 'so far', value: 3 },
        { label: 'current', sub: 'just written', value: 1, hot: true },
      ],
    },
    {
      title: 'Pre-order result',
      tag: 'Pre-order',
      body: [
        'Finishing the walk gives **4 2 1 3 6 5 7**. A parent always appears before anything below it.',
        'That makes pre-order the natural choice for copying a tree or saving it to a file: rebuild from the front and every parent exists before its children arrive.',
      ],
      lines: [3, 4, 5],
      scene: frame(PRE, 7, 'pre'),
      panel: [{ label: 'pre-order', sub: 'node, left, right', value: '4 2 1 3 6 5 7', hot: true }],
    },
    {
      title: 'In-order: node in between',
      tag: 'In-order',
      body: [
        '**In-order** goes all the way down the left side before visiting anything. The node itself is visited between its left and right subtrees.',
        'So 1 comes first, then its parent 2, then 2’s right child 3, and only then the root 4.',
      ],
      lines: [3, 4],
      scene: frame(IN, 4, 'in'),
      panel: [
        { label: 'visited', sub: 'so far', value: 4 },
        { label: 'current', sub: 'just written', value: 4, hot: true },
      ],
    },
    {
      title: 'In-order comes out sorted',
      tag: 'In-order',
      body: [
        'The full in-order walk is **1 2 3 4 5 6 7**. In this tree every left subtree holds smaller values and every right subtree larger ones, so in-order reads them back in sorted order.',
        'That property is what binary search trees are built on.',
      ],
      lines: [3, 4, 5],
      scene: frame(IN, 7, 'in'),
      panel: [{ label: 'in-order', sub: 'left, node, right', value: '1 2 3 4 5 6 7', hot: true }],
    },
    {
      title: 'Post-order: children first',
      tag: 'Post-order',
      body: [
        '**Post-order** visits both subtrees before the node: **1 3 2 5 7 6 4**. The root is always last.',
        'Use it when a node needs answers from its children first, such as computing heights or freeing memory bottom-up.',
      ],
      lines: [3, 5],
      scene: frame(POST, 7, 'post'),
      panel: [
        { label: 'post-order', sub: 'left, right, node', value: '1 3 2 5 7 6 4', hot: true },
        { label: 'last', sub: 'always the root', value: 4 },
      ],
    },
    {
      title: 'Level order uses a queue',
      tag: 'Level order',
      body: [
        '**Level order** reads the tree row by row, top to bottom. Recursion cannot do that directly, so we use a queue.',
        'Take a node from the front, visit it, add its children to the back. After visiting 4, 2 and 6, the queue holds the whole next row: 1, 3, 5, 7.',
      ],
      lines: [7, 8, 9, 10, 11],
      scene: frame(LEVEL, 3, 'level', [
        { type: 'array', id: 'q', at: [250, 250], title: 'queue', cells: [1, 3, 5, 7], tone: 'blush', index: false,
          pointers: [{ i: 0, label: 'front' }] },
      ]),
      panel: [
        { label: 'visited', sub: '4, 2, 6', value: 3 },
        { label: 'queue', sub: 'next row', value: '1 3 5 7', hot: true },
      ],
    },
    {
      title: 'All four orders',
      tag: 'Result',
      body: [
        'Level order finishes as **4 2 6 1 3 5 7**. Every traversal visits each node once, so each costs **O(n)** time.',
        'The recursive ones use O(h) stack space for a tree of height h; level order needs room for the widest row in its queue.',
      ],
      lines: [8],
      scene: frame(LEVEL, 7, 'level', [
        { type: 'array', id: 'q', at: [250, 250], title: 'queue', cells: [{ v: '', tone: 'ghost' }], index: false },
      ]),
      panel: [
        { label: 'pre', value: '4 2 1 3 6 5 7' },
        { label: 'in', value: '1 2 3 4 5 6 7' },
        { label: 'post', value: '1 3 2 5 7 6 4' },
        { label: 'level', value: '4 2 6 1 3 5 7', hot: true },
        { label: 'time', sub: 'each', value: 'O(n)' },
      ],
    },
  ],
}
