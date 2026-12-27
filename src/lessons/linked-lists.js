// Singly linked list: traverse, push to the front, insert after a node, delete after a node.
const nd = (v, extra = {}) => ({ v, id: 'n' + v, ...extra })
const chain = (n) => [...Array(n - 1).keys()].map((i) => ({ from: i, to: i + 1 })).concat([{ from: n - 1, to: null }])
const list = (nodes, extra = {}) => ({ type: 'list', id: 'L', rowGap: 130, nodes, links: chain(nodes.length), ...extra })

export default {
  panelTitle: 'Pointers',
  code: [
    'node: { value, next }',
    'curr ← head',
    'while curr ≠ null:',
    '    visit(curr.value);  curr ← curr.next',
    'pushFront(x):  n ← new node(x)',
    '    n.next ← head;  head ← n',
    'insertAfter(p, x):  n ← new node(x)',
    '    n.next ← p.next;  p.next ← n',
    'deleteAfter(p):',
    '    p.next ← p.next.next',
  ],
  steps: [
    {
      title: 'Nodes joined by arrows',
      tag: 'Concept',
      body: [
        'A **linked list** keeps each value in its own little node. A node holds the value plus a `next` pointer saying where the following node lives.',
        'The nodes can sit anywhere in memory. All we keep is `head`, the first node. The last node points to `null`, which marks the end.',
      ],
      picture: 'A treasure hunt: each clue only tells you where to find the next clue.',
      lines: [1],
      scene: [list([nd(3), nd(8), nd(5)], { pointers: [{ i: 0, label: 'head' }] })],
      panel: [
        { label: 'head', sub: 'first node', value: 3 },
        { label: 'length', sub: 'nodes', value: 3 },
        { label: 'tail.next', sub: 'end marker', value: 'null' },
      ],
    },
    {
      title: 'Follow the arrows',
      tag: 'Traverse',
      body: [
        'There is no index to jump to. To reach a node we start at `head` and follow `next` one hop at a time.',
        'Here `curr` has visited 3 and hopped to 8. One more hop reaches 5, and the hop after that gives `null`, which ends the loop. Reaching the k-th node costs **O(k)**.',
      ],
      lines: [2, 3, 4],
      scene: [list([nd(3, { tone: 'blush' }), nd(8), nd(5)], {
        hot: [1],
        links: [{ from: 0, to: 1, tone: 'accent' }, { from: 1, to: 2 }, { from: 2, to: null }],
        pointers: [{ i: 0, label: 'head' }, { i: 1, label: 'curr', tone: 'accent' }],
      })],
      panel: [
        { label: 'visited', sub: 'so far', value: '3' },
        { label: 'curr', sub: 'current node', value: 8, hot: true },
      ],
    },
    {
      title: 'New node points at head',
      tag: 'Insert',
      body: [
        'To add 1 at the front, make a fresh node and point its `next` at the current head, the node holding 3.',
        'Nothing else in the list moves. The new node simply hooks onto the front.',
      ],
      lines: [5, 6],
      scene: [list([nd(1, { tone: 'accent' }), nd(3), nd(8), nd(5)], {
        links: [{ from: 0, to: 1, tone: 'accent' }, { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: null }],
        pointers: [{ i: 0, label: 'n', tone: 'accent' }, { i: 1, label: 'head' }],
      })],
      panel: [
        { label: 'n', sub: 'new node', value: 1, hot: true },
        { label: 'n.next', sub: 'old head', value: 3 },
      ],
    },
    {
      title: 'Move head to the new node',
      tag: 'Insert',
      body: [
        'Now set `head ← n`. The list reads 1 → 3 → 8 → 5.',
        'That was two pointer writes no matter how long the list is, so inserting at the front is **O(1)**. An array would have shifted every item.',
      ],
      lines: [6],
      scene: [list([nd(1, { tone: 'accent' }), nd(3), nd(8), nd(5)], { pointers: [{ i: 0, label: 'head', tone: 'accent' }] })],
      panel: [
        { label: 'head', sub: 'first node', value: 1, hot: true },
        { label: 'length', sub: 'nodes', value: 4 },
      ],
    },
    {
      title: 'Insert after 8: link out first',
      tag: 'Insert',
      body: [
        'Say we hold a pointer `p` to the node 8 and want 6 right after it. Make the node, then point it at what comes after p, the node 5.',
        'Order matters: if we overwrote `p.next` first we would lose our only route to 5.',
      ],
      lines: [7, 8],
      scene: [list([nd(1), nd(3), nd(8, { tone: 'blush' }), nd(5), nd(6, { pos: 2.5, row: -1, tone: 'accent' })], {
        links: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: null }, { from: 4, to: 3, tone: 'accent' }],
        pointers: [{ i: 0, label: 'head' }, { i: 2, label: 'p' }, { i: 4, label: 'n', tone: 'accent' }],
      })],
      panel: [
        { label: 'p', sub: 'insert after', value: 8 },
        { label: 'n.next', sub: 'was p.next', value: 5, hot: true },
      ],
    },
    {
      title: 'Then point p at the new node',
      tag: 'Insert',
      body: [
        'Now redirect `p.next` to the new node. The list reads 1 → 3 → 8 → 6 → 5.',
        'Again just two writes: **O(1)**, as long as we already have `p`. Finding p in the first place is the O(n) part.',
      ],
      lines: [8],
      scene: [list([nd(1), nd(3), nd(8, { tone: 'blush' }), nd(5), nd(6, { pos: 2.5, row: -1, tone: 'accent' })], {
        links: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 4, tone: 'accent' }, { from: 4, to: 3 }, { from: 3, to: null }],
        pointers: [{ i: 0, label: 'head' }, { i: 2, label: 'p' }, { i: 4, label: 'n', tone: 'accent' }],
      })],
      panel: [
        { label: 'p.next', sub: 'now', value: 6, hot: true },
        { label: 'length', sub: 'nodes', value: 5 },
      ],
    },
    {
      title: 'Delete by skipping a node',
      tag: 'Delete',
      body: [
        'To remove 8 we need the node **before** it, here 3. Set `p.next ← p.next.next`, so 3 now points straight at 6.',
        'Nobody points at 8 any more, so it has dropped out of the list. A singly linked list cannot look backwards, which is why we must hold the node before.',
      ],
      lines: [9, 10],
      scene: [list([nd(1), nd(3, { tone: 'blush' }), nd(8, { tone: 'dim', row: -1 }), nd(6), nd(5)], {
        links: [{ from: 0, to: 1 }, { from: 1, to: 3, tone: 'accent', bend: 0 }, { from: 2, to: 3, tone: 'dim' }, { from: 3, to: 4 }, { from: 4, to: null }],
        pointers: [{ i: 0, label: 'head' }, { i: 1, label: 'p', tone: 'accent' }],
      })],
      panel: [
        { label: 'p', sub: 'node before', value: 3 },
        { label: 'p.next', sub: 'skips 8', value: 6, hot: true },
      ],
    },
    {
      title: 'Cheap edits, slow lookups',
      tag: 'Result',
      body: [
        'The list is 1 → 3 → 6 → 5. Inserting or deleting next to a node we already hold is **O(1)**: just rewire a pointer or two.',
        'Finding a value or the k-th node still means walking from head, **O(n)**. Each node also pays for one extra pointer of memory.',
      ],
      lines: [2, 3, 4],
      scene: [list([nd(1), nd(3), nd(6), nd(5)], { pointers: [{ i: 0, label: 'head' }] })],
      panel: [
        { label: 'insert/delete', sub: 'at a known node', value: 'O(1)', hot: true },
        { label: 'search', sub: 'walk from head', value: 'O(n)' },
      ],
    },
  ],
}
