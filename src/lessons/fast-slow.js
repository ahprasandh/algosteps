// Fast & slow pointers: find the middle of a list, then detect a cycle (Floyd's tortoise and hare).
const nd = (v, extra = {}) => ({ v, id: 'n' + v, ...extra })

// Straight list 1 → 2 → 3 → 4 → 5 → null
const line = (slow, fast, extra = {}) => ({
  type: 'list', id: 'L',
  nodes: [1, 2, 3, 4, 5].map((v, i) => nd(v, { tone: i === slow ? 'accent' : i === fast ? 'blush' : undefined })),
  links: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 4 }, { from: 4, to: null }],
  pointers: [{ i: slow, label: 'slow', tone: 'accent' }, { i: fast, label: 'fast' }],
  ...extra,
})

// Loop list 1 → 2 → 3 → 4 → 5 → 6 → back to 3, bent into a ring shape
const LOOP = [[0, 0], [1, 0], [2, 0], [3, 0], [3, -1], [2, -1]]
const loop = (slow, fast, { meet = false, back = undefined } = {}) => ({
  type: 'list', id: 'L', rowGap: 150,
  nodes: [1, 2, 3, 4, 5, 6].map((v, i) => nd(v, {
    pos: LOOP[i][0], row: LOOP[i][1],
    tone: meet && i === slow ? 'mint' : i === slow ? 'accent' : i === fast ? 'blush' : undefined,
  })),
  links: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 4 }, { from: 4, to: 5 }, { from: 5, to: 2, tone: back }],
  pointers: [{ i: slow, label: 'slow', tone: 'accent' }, { i: fast, label: 'fast' }],
})

export default {
  panelTitle: 'Pointers',
  code: [
    'slow ← head,  fast ← head',
    'while fast ≠ null and fast.next ≠ null:',
    '    slow ← slow.next           // one hop',
    '    fast ← fast.next.next      // two hops',
    '    if slow = fast: return "cycle"',
    'return slow                    // no cycle: the middle',
  ],
  steps: [
    {
      title: 'Two pointers, two speeds',
      tag: 'Concept',
      body: [
        'Start two pointers at the head of 1 → 2 → 3 → 4 → 5. Each round, `slow` moves one node and `fast` moves two.',
        'Because fast covers twice the ground, the gap between them tells us things about the list without ever counting its length.',
      ],
      picture: 'Two runners on a track, one jogging and one sprinting at double pace.',
      lines: [1],
      scene: [line(0, 0)],
      panel: [
        { label: 'slow', sub: 'one hop per round', value: 1, hot: true },
        { label: 'fast', sub: 'two hops per round', value: 1 },
        { label: 'round', sub: 'loop count', value: 0 },
      ],
    },
    {
      title: 'Round 1',
      tag: 'Step',
      body: [
        'fast is not at the end, so we go: `slow` hops to 2, `fast` jumps over 2 and lands on 3.',
        'Fast has now walked twice as far as slow.',
      ],
      lines: [2, 3, 4],
      scene: [line(1, 2)],
      panel: [
        { label: 'slow', sub: 'one hop per round', value: 2, hot: true },
        { label: 'fast', sub: 'two hops per round', value: 3 },
        { label: 'round', sub: 'loop count', value: 1 },
      ],
    },
    {
      title: 'Fast hits the end: middle found',
      tag: 'Result',
      body: [
        'Round 2: `slow` moves to 3, `fast` moves to 5. Now `fast.next` is null, so the loop stops.',
        'When fast has reached the end, slow is halfway there. So slow sits on the **middle**: 3. One pass, no length needed.',
      ],
      lines: [2, 6],
      scene: [line(2, 4, { links: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 4 }, { from: 4, to: null, tone: 'accent' }] })],
      panel: [
        { label: 'slow', sub: 'the middle', value: 3, hot: true },
        { label: 'fast', sub: 'last node', value: 5 },
        { label: 'round', sub: 'loop count', value: 2 },
      ],
    },
    {
      title: 'A list that loops',
      tag: 'Concept',
      body: [
        'Now a broken list: 1 → 2 → 3 → 4 → 5 → 6, but 6 points back to 3 instead of null. Following `next` would go round forever.',
        'Can we notice the **cycle** without remembering every node we have seen? Run the same two pointers.',
      ],
      lines: [1],
      scene: [loop(0, 0, { back: 'accent' })],
      panel: [
        { label: 'slow', sub: 'one hop per round', value: 1, hot: true },
        { label: 'fast', sub: 'two hops per round', value: 1 },
        { label: 'round', sub: 'loop count', value: 0 },
      ],
    },
    {
      title: 'Both enter the loop',
      tag: 'Step',
      body: [
        'Round 1 puts slow on 2 and fast on 3. After round 2, `slow` is on 3 and `fast` is on 5.',
        'Fast never meets null, so it just keeps circling 3 → 4 → 5 → 6 → 3 and waits for slow to come in.',
      ],
      lines: [2, 3, 4],
      scene: [loop(2, 4)],
      panel: [
        { label: 'slow', sub: 'one hop per round', value: 3, hot: true },
        { label: 'fast', sub: 'two hops per round', value: 5 },
        { label: 'round', sub: 'loop count', value: 2 },
      ],
    },
    {
      title: 'Fast laps around',
      tag: 'Step',
      body: [
        'Round 3: `slow` moves to 4. `fast` goes 5 → 6 → 3, round the back of the loop.',
        'Inside the loop, fast is now one node **behind** slow. Each round it gains one more node, so the gap can only shrink.',
      ],
      lines: [3, 4],
      scene: [loop(3, 2, { back: 'accent' })],
      panel: [
        { label: 'slow', sub: 'one hop per round', value: 4, hot: true },
        { label: 'fast', sub: 'two hops per round', value: 3 },
        { label: 'gap', sub: 'fast behind slow', value: 1 },
      ],
    },
    {
      title: 'They meet: cycle found',
      tag: 'Compare',
      body: [
        'Round 4: `slow` moves to 5, `fast` goes 3 → 4 → 5. Both pointers are on the same node, so `slow = fast`.',
        'In a list with an end, fast would have hit null first. Meeting is proof of a **cycle**.',
      ],
      lines: [5],
      scene: [loop(4, 4, { meet: true })],
      panel: [
        { label: 'slow', sub: 'one hop per round', value: 5, hot: true },
        { label: 'fast', sub: 'two hops per round', value: 5, hot: true },
        { label: 'round', sub: 'loop count', value: 4 },
      ],
    },
    {
      title: 'Why it always works',
      tag: 'Result',
      body: [
        'Once both are in the loop, fast closes the gap by exactly one node per round, so it cannot jump over slow. They meet within one lap.',
        'Time **O(n)**, extra space **O(1)**: just two pointers, no set of visited nodes. The same trick finds middles, cycles and the k-th node from the end.',
      ],
      lines: [2, 5, 6],
      scene: [loop(4, 4, { meet: true, back: 'accent' })],
      panel: [
        { label: 'time', sub: 'within a lap', value: 'O(n)', hot: true },
        { label: 'space', sub: 'two pointers', value: 'O(1)' },
      ],
    },
  ],
}
