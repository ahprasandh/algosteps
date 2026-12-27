// Reverse a singly linked list in place with three pointers: prev, curr, next.
// Node 0 is a dashed "null" block standing in for the empty prev pointer.
const NUL = 0
const nodes = (done = [], hot = null, hide = false) => [
  { v: 'null', id: 'nul', tone: 'ghost', hidden: hide },
  ...[1, 2, 3, 4].map((v, k) => ({ v, id: 'n' + v, tone: k + 1 === hot ? 'accent' : done.includes(k + 1) ? 'dark' : undefined })),
]
// flipped: how many of the nodes 1..k already point backwards. cut: a node whose old forward link is gone.
const links = (flipped, { saved = null, flipTone = null, cut = null } = {}) => {
  const out = []
  for (let i = 1; i <= 4; i++) {
    if (i <= flipped) out.push({ from: i, to: i - 1, tone: i === flipped ? flipTone : undefined })
    else if (i !== cut) out.push({ from: i, to: i < 4 ? i + 1 : null, tone: i === saved ? 'accent' : undefined })
  }
  return out
}
const list = (nodesArr, linksArr, pointers) => ({ type: 'list', id: 'L', gap: 62, nodes: nodesArr, links: linksArr, pointers })

export default {
  panelTitle: 'Pointers',
  code: [
    'prev ← null',
    'curr ← head',
    'while curr ≠ null:',
    '    next ← curr.next      // remember the rest',
    '    curr.next ← prev      // flip the arrow',
    '    prev ← curr',
    '    curr ← next',
    'head ← prev',
  ],
  steps: [
    {
      title: 'Turn every arrow around',
      tag: 'Concept',
      body: [
        'We have 1 → 2 → 3 → 4 → null and want 4 → 3 → 2 → 1 → null, using the same nodes and no extra list.',
        'The values never move. We only **flip each next pointer** so it points at the node before it, one node at a time.',
      ],
      picture: 'A queue where everyone is pointing at the person ahead, and one by one they turn to point at the person behind.',
      lines: [1, 2],
      scene: [list(nodes([], null, true), links(0), [{ i: 1, label: 'head' }])],
      panel: [
        { label: 'head', sub: 'first node', value: 1 },
        { label: 'goal head', sub: 'after reversing', value: 4 },
      ],
    },
    {
      title: 'Set up prev and curr',
      tag: 'Setup',
      body: [
        '`prev` starts as null: the first node will become the last, and the last node points to nothing.',
        '`curr` starts at the head, node 1. It is the node whose arrow we flip next.',
      ],
      lines: [1, 2],
      scene: [list(nodes([], 1), links(0), [{ i: NUL, label: 'prev' }, { i: 1, label: 'curr', tone: 'accent' }])],
      panel: [
        { label: 'prev', sub: 'already reversed', value: 'null' },
        { label: 'curr', sub: 'to flip', value: 1, hot: true },
      ],
    },
    {
      title: 'Save the rest of the list',
      tag: 'Step',
      body: [
        'Before touching 1’s arrow, store where it leads: `next ← curr.next`, which is node 2.',
        'This is the crucial move. The moment we flip 1’s arrow, `next` is our only way to reach 2, 3 and 4.',
      ],
      lines: [4],
      scene: [list(nodes([], 1), links(0, { saved: 1 }), [{ i: NUL, label: 'prev' }, { i: 1, label: 'curr', tone: 'accent' }, { i: 2, label: 'next' }])],
      panel: [
        { label: 'curr', sub: 'to flip', value: 1, hot: true },
        { label: 'next', sub: 'saved', value: 2 },
      ],
    },
    {
      title: 'Flip one arrow',
      tag: 'Flip',
      body: [
        '`curr.next ← prev`: node 1 now points at null. Its link to 2 is gone.',
        'For a moment the list is split in two pieces: 1 → null, and 2 → 3 → 4 held only by `next`.',
      ],
      lines: [5],
      scene: [list(nodes([], 1), links(1, { flipTone: 'accent' }), [{ i: NUL, label: 'prev' }, { i: 1, label: 'curr', tone: 'accent' }, { i: 2, label: 'next' }])],
      panel: [
        { label: '1.next', sub: 'was 2', value: 'null', hot: true },
        { label: 'next', sub: 'saved', value: 2 },
      ],
    },
    {
      title: 'Step both pointers forward',
      tag: 'Step',
      body: [
        'Shift along: `prev ← curr` (node 1) and `curr ← next` (node 2).',
        'Everything left of curr is now a correctly reversed list headed by prev. Here that is just 1 → null.',
      ],
      lines: [6, 7],
      scene: [list(nodes([1], 2), links(1), [{ i: 1, label: 'prev' }, { i: 2, label: 'curr', tone: 'accent' }])],
      panel: [
        { label: 'prev', sub: 'reversed part', value: 1 },
        { label: 'curr', sub: 'to flip', value: 2, hot: true },
      ],
    },
    {
      title: 'Same dance for 2 and 3',
      tag: 'Repeat',
      body: [
        'The loop repeats the four lines. Node 2 flips to point at 1, then node 3 flips to point at 2.',
        'Now `prev` is 3, giving the reversed part 3 → 2 → 1 → null, and `curr` is 4.',
      ],
      lines: [3, 4, 5, 6, 7],
      scene: [list(nodes([1, 2, 3], 4), links(3), [{ i: 3, label: 'prev' }, { i: 4, label: 'curr', tone: 'accent' }])],
      panel: [
        { label: 'prev', sub: 'reversed part', value: 3 },
        { label: 'curr', sub: 'to flip', value: 4, hot: true },
        { label: 'flipped', sub: 'arrows so far', value: 3 },
      ],
    },
    {
      title: 'Last flip, then move head',
      tag: 'Flip',
      body: [
        'Node 4 saves `next` = null, flips to point at 3, and the pointers step on: `prev` is 4, `curr` is null. The loop ends.',
        'The old tail is the new front, so finish with `head ← prev`.',
      ],
      lines: [3, 8],
      scene: [list(nodes([1, 2, 3, 4]), links(4, { flipTone: 'accent' }), [{ i: 4, label: 'prev' }, { i: 4, label: 'head', tone: 'accent' }])],
      panel: [
        { label: 'curr', sub: 'ran off the end', value: 'null' },
        { label: 'head', sub: 'was 1', value: 4, hot: true },
      ],
    },
    {
      title: 'Reversed in one pass',
      tag: 'Result',
      body: [
        'Read from the new head: 4 → 3 → 2 → 1 → null. No node moved in memory; only four arrows changed.',
        'Each node is visited once, so it is **O(n)** time, and we used three pointers, so **O(1)** extra space.',
      ],
      lines: [8],
      scene: [list(
        [{ v: 'null', id: 'nul', tone: 'ghost', pos: 4 }, ...[1, 2, 3, 4].map((v) => ({ v, id: 'n' + v, pos: 4 - v }))],
        [{ from: 4, to: 3 }, { from: 3, to: 2 }, { from: 2, to: 1 }, { from: 1, to: 0 }],
        [{ i: 4, label: 'head', tone: 'accent' }],
      )],
      panel: [
        { label: 'time', sub: 'one pass', value: 'O(n)', hot: true },
        { label: 'space', sub: 'three pointers', value: 'O(1)' },
      ],
    },
  ],
}
