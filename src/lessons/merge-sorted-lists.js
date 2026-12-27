// Merge two sorted linked lists by splicing their nodes onto one output chain behind a dummy node.
// Row 0 holds list A, row 1 list B, row 2 the output. A node glides down to row 2 when it is spliced.
const COS = Math.cos(Math.PI / 6)
const W = 40, GAP = 40, ROWGAP = 140
const toPlan = (wx, wy) => [(wx - wy) * COS, (wx + wy) / 2] // inverse of the engine's plan()
const caption = (id, row, pos, text) => ({ type: 'text', id, at: toPlan(pos * (W + GAP) - 22, row * ROWGAP + W / 2), text, cls: 'ftitle', anchor: 'end' })

const A = [1, 4, 6], B = [2, 3, 7]
const IDS = ['d', ...A.map((v) => 'a' + v), ...B.map((v) => 'b' + v)]
const VAL = { d: 'D', a1: 1, a4: 4, a6: 6, b2: 2, b3: 3, b7: 7 }
const idx = (id) => IDS.indexOf(id)

// out: ids spliced so far (in order). opts: tones, which pointers to show, extra link tones.
function frame(out, { dummy = true, fresh = null, cmp = [], head = false, tail = true, attach = false } = {}) {
  const restA = A.map((v) => 'a' + v).filter((id) => !out.includes(id))
  const restB = B.map((v) => 'b' + v).filter((id) => !out.includes(id))
  const nodes = IDS.map((id) => {
    let row, pos
    if (id === 'd') { row = 2; pos = 0 }
    else if (out.includes(id)) { row = 2; pos = out.indexOf(id) + 1 }
    else if (id[0] === 'a') { row = 0; pos = A.indexOf(VAL[id]) + 1 }
    else { row = 1; pos = B.indexOf(VAL[id]) + 1 }
    let tone
    if (id === 'd') tone = head ? 'dim' : 'dark'
    else if (id === fresh) tone = 'accent'
    else if (cmp.includes(id)) tone = 'blush'
    return { v: VAL[id], id, row, pos, tone, hidden: id === 'd' && !dummy }
  })
  const links = []
  const chain = ['d', ...out]
  if (dummy) chain.slice(0, -1).forEach((id, k) => links.push({ from: idx(id), to: idx(chain[k + 1]), tone: chain[k + 1] === fresh ? 'accent' : head && id === 'd' ? 'dim' : undefined }))
  ;[restA, restB].forEach((rest) => rest.slice(0, -1).forEach((id, k) => links.push({ from: idx(id), to: idx(rest[k + 1]) })))
  const last = chain[chain.length - 1]
  if (!restA.length && !restB.length) links.push({ from: idx(last), to: null })
  else {
    if (restA.length) links.push({ from: idx(restA[restA.length - 1]), to: null })
    if (restB.length) links.push({ from: idx(restB[restB.length - 1]), to: null })
  }
  const pointers = []
  if (restA.length) pointers.push({ i: idx(restA[0]), label: 'a' })
  if (restB.length) pointers.push({ i: idx(restB[0]), label: 'b' })
  if (tail && dummy) pointers.push({ i: idx(last), label: 'tail', tone: 'accent' })
  if (head) pointers.push({ i: idx(out[0]), label: 'head', tone: 'accent' })
  return [
    { type: 'list', id: 'L', gap: GAP, rowGap: ROWGAP, nodes, links, pointers },
    caption('tA', 0, 1, 'A'),
    caption('tB', 1, 1, 'B'),
    ...(dummy ? [caption('tO', 2, 0, 'out')] : []),
  ]
}

export default {
  panelTitle: 'Merge',
  code: [
    'dummy ← new node,  tail ← dummy',
    'while a ≠ null and b ≠ null:',
    '    if a.value ≤ b.value:',
    '        tail.next ← a;  a ← a.next',
    '    else:',
    '        tail.next ← b;  b ← b.next',
    '    tail ← tail.next',
    'tail.next ← (a if a ≠ null else b)',
    'return dummy.next',
  ],
  steps: [
    {
      title: 'Two sorted chains',
      tag: 'Concept',
      body: [
        'List A is 1 → 4 → 6 and list B is 2 → 3 → 7. Both are already sorted. We want one sorted list holding all six values.',
        'We will not copy anything. We **splice**: unhook nodes from A and B and chain them onto the output in order.',
      ],
      picture: 'Two sorted piles of exam papers: keep taking whichever top paper comes first alphabetically.',
      lines: [2],
      scene: frame([], { dummy: false }),
      panel: [
        { label: 'A', sub: 'sorted', value: '1 4 6' },
        { label: 'B', sub: 'sorted', value: '2 3 7' },
      ],
    },
    {
      title: 'A dummy node to build on',
      tag: 'Setup',
      body: [
        'Create a throwaway **dummy** node D and let `tail` point at it. Every chosen node gets attached after `tail`.',
        'The dummy means even the very first node is "attach after tail", so there is no special case for an empty output.',
      ],
      lines: [1],
      scene: frame([], { cmp: ['a1', 'b2'] }),
      panel: [
        { label: 'a', sub: 'front of A', value: 1 },
        { label: 'b', sub: 'front of B', value: 2 },
        { label: 'tail', sub: 'end of output', value: 'D' },
      ],
    },
    {
      title: '1 vs 2: take 1',
      tag: 'Compare',
      body: [
        'Compare the two fronts. 1 ≤ 2, so splice node 1 after the dummy: `tail.next ← a`.',
        'Then advance `a` to 4 and move `tail` onto 1. Only pointers changed.',
      ],
      lines: [3, 4, 7],
      scene: frame(['a1'], { fresh: 'a1' }),
      panel: [
        { label: 'compare', sub: 'a vs b', value: '1 ≤ 2' },
        { label: 'tail', sub: 'end of output', value: 1, hot: true },
      ],
    },
    {
      title: '4 vs 2: take 2',
      tag: 'Compare',
      body: [
        'Now the fronts are 4 and 2. 2 is smaller, so node 2 is spliced from B, and `b` moves to 3.',
      ],
      lines: [5, 6, 7],
      scene: frame(['a1', 'b2'], { fresh: 'b2' }),
      panel: [
        { label: 'compare', sub: 'a vs b', value: '4 > 2' },
        { label: 'tail', sub: 'end of output', value: 2, hot: true },
      ],
    },
    {
      title: '4 vs 3: take 3',
      tag: 'Compare',
      body: [
        'B wins again: 3 < 4. Node 3 joins the output and `b` moves on to 7.',
        'The output so far, 1 → 2 → 3, is always sorted because we only ever take the smallest remaining front.',
      ],
      lines: [5, 6, 7],
      scene: frame(['a1', 'b2', 'b3'], { fresh: 'b3' }),
      panel: [
        { label: 'compare', sub: 'a vs b', value: '4 > 3' },
        { label: 'tail', sub: 'end of output', value: 3, hot: true },
      ],
    },
    {
      title: '4 vs 7: take 4',
      tag: 'Compare',
      body: ['Back to A: 4 ≤ 7. Node 4 is spliced on and `a` moves to 6.'],
      lines: [3, 4, 7],
      scene: frame(['a1', 'b2', 'b3', 'a4'], { fresh: 'a4' }),
      panel: [
        { label: 'compare', sub: 'a vs b', value: '4 ≤ 7' },
        { label: 'tail', sub: 'end of output', value: 4, hot: true },
      ],
    },
    {
      title: '6 vs 7: take 6',
      tag: 'Compare',
      body: [
        '6 ≤ 7, so node 6 goes on. Now `a` is null: list A is used up and the loop stops.',
      ],
      lines: [2, 3, 4, 7],
      scene: frame(['a1', 'b2', 'b3', 'a4', 'a6'], { fresh: 'a6' }),
      panel: [
        { label: 'compare', sub: 'a vs b', value: '6 ≤ 7' },
        { label: 'a', sub: 'front of A', value: 'null' },
        { label: 'tail', sub: 'end of output', value: 6, hot: true },
      ],
    },
    {
      title: 'Attach whatever is left',
      tag: 'Step',
      body: [
        'B still holds 7. Everything left in a list is sorted and larger than what we took, so one link attaches the whole remainder: `tail.next ← b`.',
        'Had B still held ten nodes, this would still be a single pointer write.',
      ],
      lines: [8],
      scene: frame(['a1', 'b2', 'b3', 'a4', 'a6', 'b7'], { fresh: 'b7' }),
      panel: [{ label: 'tail.next', sub: 'rest of B', value: 7, hot: true }],
    },
    {
      title: 'Skip the dummy and return',
      tag: 'Result',
      body: [
        'The real list starts after the dummy: `dummy.next` is 1, giving 1 → 2 → 3 → 4 → 6 → 7.',
        'Each step moves one node, so it is **O(n + m)** time for lists of length n and m, and **O(1)** extra space since nodes are reused.',
      ],
      lines: [9],
      scene: frame(['a1', 'b2', 'b3', 'a4', 'a6', 'b7'], { head: true, tail: false }),
      panel: [
        { label: 'time', sub: 'one pass', value: 'O(n + m)', hot: true },
        { label: 'space', sub: 'nodes reused', value: 'O(1)' },
      ],
    },
  ],
}
