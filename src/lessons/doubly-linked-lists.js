// Doubly linked list: prev + next pointers, O(1) removal and insertion at a known node, sentinels.
// next arrows are drawn as the upper arc of each pair, prev arrows as the thinner lower arc.
const nd = (v, extra = {}) => ({ v, id: 'n' + v, ...extra })
const BEND = 12
const nxt = (from, to, tone) => ({ from, to, bend: BEND, tone })
const prv = (from, to, tone) => ({ from, to, bend: BEND, tone: tone || 'back' })
const pairs = (n) => [...Array(n - 1).keys()].flatMap((i) => [nxt(i, i + 1), prv(i + 1, i)])
const list = (nodes, extra = {}) => ({ type: 'list', id: 'L', gap: 72, rowGap: 150, nodes, links: pairs(nodes.length), ...extra })
const ends = (n) => [{ i: 0, label: 'head' }, { i: n - 1, label: 'tail' }]

export default {
  panelTitle: 'Pointers',
  code: [
    'node: { value, prev, next }',
    'curr ← tail',
    'while curr ≠ null:  visit(curr);  curr ← curr.prev',
    'remove(x):',
    '    x.prev.next ← x.next',
    '    x.next.prev ← x.prev',
    'insertAfter(p, x):',
    '    x.prev ← p;  x.next ← p.next',
    '    p.next.prev ← x;  p.next ← x',
    '// sentinels: dummy head and tail, never removed',
  ],
  steps: [
    {
      title: 'Arrows in both directions',
      tag: 'Concept',
      body: [
        'In a **doubly linked list** every node has two pointers: `next` to the node after it and `prev` to the node before it.',
        'Our list is 2 ⇄ 4 ⇄ 7 ⇄ 9. We keep both `head` and `tail`, so either end is one step away.',
      ],
      picture: 'A train where each carriage is coupled to the one in front and the one behind.',
      lines: [1],
      scene: [list([nd(2), nd(4), nd(7), nd(9)], { pointers: ends(4) })],
      panel: [
        { label: 'head', sub: 'first node', value: 2 },
        { label: 'tail', sub: 'last node', value: 9 },
        { label: 'pointers', sub: 'per node', value: 2 },
      ],
    },
    {
      title: 'Walking backwards',
      tag: 'Traverse',
      body: [
        'A singly linked list can only go forward. Here we can also start at `tail` and follow `prev`.',
        '`curr` began at 9 and has stepped back to 7. Next it would visit 4, then 2.',
      ],
      lines: [2, 3],
      scene: [list([nd(2), nd(4), nd(7), nd(9, { tone: 'blush' })], {
        hot: [2],
        links: [nxt(0, 1), prv(1, 0), nxt(1, 2), prv(2, 1), nxt(2, 3), prv(3, 2, 'accent')],
        pointers: [{ i: 0, label: 'head' }, { i: 3, label: 'tail' }, { i: 2, label: 'curr', tone: 'accent' }],
      })],
      panel: [
        { label: 'visited', sub: 'from the back', value: '9' },
        { label: 'curr', sub: 'current node', value: 7, hot: true },
      ],
    },
    {
      title: 'Removing 7: neighbours known',
      tag: 'Delete',
      body: [
        'Suppose some other code hands us a pointer `x` to the node 7 and asks us to remove it.',
        'We do not have to search for the node before it: `x.prev` is 4 and `x.next` is 9, both stored right inside x.',
      ],
      lines: [4],
      scene: [list([nd(2), nd(4, { tone: 'blush' }), nd(7, { tone: 'accent' }), nd(9, { tone: 'blush' })], {
        pointers: [...ends(4), { i: 2, label: 'x', tone: 'accent' }],
      })],
      panel: [
        { label: 'x', sub: 'node to remove', value: 7, hot: true },
        { label: 'x.prev', sub: 'before', value: 4 },
        { label: 'x.next', sub: 'after', value: 9 },
      ],
    },
    {
      title: 'Bridge over the gap',
      tag: 'Delete',
      body: [
        'Two writes: 4’s `next` now goes to 9, and 9’s `prev` now goes back to 4.',
        'Walking in either direction skips 7 now, so it is out of the list. Its own pointers no longer matter.',
      ],
      lines: [5, 6],
      scene: [list([nd(2), nd(4, { tone: 'blush' }), nd(7, { tone: 'dim', row: 1 }), nd(9, { tone: 'blush' })], {
        links: [nxt(0, 1), prv(1, 0), nxt(1, 3, 'accent'), prv(3, 1, 'accent'), { from: 2, to: 3, tone: 'dim' }, { from: 2, to: 1, tone: 'dim' }],
        pointers: ends(4),
      })],
      panel: [
        { label: '4.next', sub: 'was 7', value: 9, hot: true },
        { label: '9.prev', sub: 'was 7', value: 4, hot: true },
      ],
    },
    {
      title: 'Delete is O(1)',
      tag: 'Delete',
      body: [
        'The list is 2 ⇄ 4 ⇄ 9. Removing a node we already hold took two pointer writes, so it is **O(1)**.',
        'A singly linked list would first have to walk from head to find the node before 7, which is O(n).',
      ],
      lines: [4, 5, 6],
      scene: [list([nd(2), nd(4), nd(9)], { pointers: ends(3) })],
      panel: [
        { label: 'length', sub: 'nodes', value: 3 },
        { label: 'remove(x)', sub: 'cost', value: 'O(1)', hot: true },
      ],
    },
    {
      title: 'Insert 5: set its own links',
      tag: 'Insert',
      body: [
        'Now put a new node 5 after `p` = 4. First fill in the new node: `x.prev ← 4` and `x.next ← 9`.',
        'This touches nothing in the list yet, so nobody can see 5 so far.',
      ],
      lines: [7, 8],
      scene: [list([nd(2), nd(4, { tone: 'blush' }), nd(5, { tone: 'accent', row: 1, pos: 1.5 }), nd(9)], {
        links: [nxt(0, 1), prv(1, 0), nxt(1, 3), prv(3, 1), { from: 2, to: 3, tone: 'accent' }, { from: 2, to: 1, tone: 'accent' }],
        pointers: [...ends(4), { i: 1, label: 'p' }, { i: 2, label: 'x', tone: 'accent' }],
      })],
      panel: [
        { label: 'x.prev', sub: 'set to p', value: 4, hot: true },
        { label: 'x.next', sub: 'set to p.next', value: 9, hot: true },
      ],
    },
    {
      title: 'Then hook the neighbours',
      tag: 'Insert',
      body: [
        'Now point the neighbours at it: 9’s `prev` becomes 5, and 4’s `next` becomes 5.',
        'Four writes in total and no walking, so insertion next to a known node is also **O(1)**. The list reads 2 ⇄ 4 ⇄ 5 ⇄ 9.',
      ],
      lines: [9],
      scene: [list([nd(2), nd(4, { tone: 'blush' }), nd(5, { tone: 'accent', row: 1, pos: 1.5 }), nd(9)], {
        links: [nxt(0, 1), prv(1, 0), nxt(1, 2, 'accent'), prv(2, 1), nxt(2, 3), prv(3, 2, 'accent')],
        pointers: [...ends(4), { i: 1, label: 'p' }],
      })],
      panel: [
        { label: '4.next', sub: 'was 9', value: 5, hot: true },
        { label: '9.prev', sub: 'was 4', value: 5, hot: true },
      ],
    },
    {
      title: 'Sentinels remove edge cases',
      tag: 'Result',
      body: [
        'Removing the first or last node would normally need special cases, because `prev` or `next` is null there. Many implementations add two dummy **sentinel** nodes, H and T, that are never removed. Every real node then always has both neighbours.',
        'Cost: insert and delete at a known node **O(1)**, search **O(n)**, and two pointers of extra memory per node.',
      ],
      lines: [10],
      scene: [list([nd('H', { tone: 'dark' }), nd(2), nd(4), nd(5), nd(9), nd('T', { tone: 'dark' })], {
        pointers: [{ i: 0, label: 'head' }, { i: 5, label: 'tail' }],
      })],
      panel: [
        { label: 'insert/delete', sub: 'at a known node', value: 'O(1)', hot: true },
        { label: 'search', sub: 'walk the list', value: 'O(n)' },
        { label: 'sentinels', sub: 'H and T', value: 2 },
      ],
    },
  ],
}
