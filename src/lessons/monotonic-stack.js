// Monotonic stack: next greater element for [4, 1, 3, 5, 2].
const a = [4, 1, 3, 5, 2]
const Q = { v: '?', tone: 'ghost' }
const inp = (i, extra = {}) => ({
  type: 'array', id: 'a', title: 'input', cells: a,
  ...(i !== null ? { hot: [i], pointers: [{ i, label: 'i', tone: 'accent' }] } : {}),
  ...extra,
})
const ans = (vals, newly = []) => ({
  type: 'array', id: 'ans', title: 'next', at: [0, 150],
  cells: vals.map((v, k) => (v === null ? Q : newly.includes(k) ? { v, tone: 'mint' } : v)),
})
// stack holds indices; the tag shows value and index
const st = (idx) => ({ type: 'stack', id: 's', at: [330, 30], title: 'stack', w: 80, d: 56, items: idx.map((k) => ({ label: `${a[k]} (i${k})` })) })
const note = (text, tone = 'quiet') => ({ type: 'tag', id: 'note', at: [370, 58], z: 50, text, tone, dx: 0, dy: -36 })

export default {
  panelTitle: 'Scan',
  code: [
    'nextGreater(a):',
    '    ans ← [−1] × n;  s ← empty stack   // holds indices',
    '    for i from 0 to n − 1:',
    '        while s not empty and a[top(s)] < a[i]:',
    '            ans[pop(s)] ← a[i]',
    '        push(s, i)',
    '    return ans',
  ],
  steps: [
    {
      title: 'Next greater element',
      tag: 'Concept',
      body: [
        'For each value in `[4, 1, 3, 5, 2]`, find the first value to its right that is bigger. Checking every pair would be O(n²).',
        'Instead we keep a **monotonic stack**: indices whose values only get smaller from bottom to top. These are the values still waiting for an answer.',
      ],
      picture: 'People in a queue looking right for someone taller: once a tall person shows up, everyone shorter in front of them has their answer.',
      lines: [1, 2],
      scene: [inp(null), ans([null, null, null, null, null]), st([])],
      panel: [
        { label: 'n', sub: 'values', value: 5 },
        { label: 'stack', sub: 'waiting', value: 'empty' },
      ],
    },
    {
      title: 'i = 0: push 4',
      tag: 'Push',
      body: ['The stack is empty, so there is nothing to resolve. 4 is pushed and starts **waiting** for something bigger.'],
      lines: [3, 6],
      scene: [inp(0), ans([null, null, null, null, null]), st([0])],
      panel: [
        { label: 'a[i]', sub: 'i = 0', value: 4, hot: true },
        { label: 'stack', sub: 'values, bottom → top', value: '4' },
      ],
    },
    {
      title: 'i = 1: 1 is smaller, push',
      tag: 'Push',
      body: [
        '1 is not bigger than the top (4), so it answers nobody. It is pushed on top.',
        'The stack reads 4, 1 from bottom to top: still **decreasing**, as promised.',
      ],
      lines: [4, 6],
      scene: [inp(1), ans([null, null, null, null, null]), st([0, 1])],
      panel: [
        { label: 'a[i]', sub: 'i = 1', value: 1, hot: true },
        { label: 'stack', sub: 'values, bottom → top', value: '4, 1' },
      ],
    },
    {
      title: 'i = 2: 3 resolves 1',
      tag: 'Pop',
      body: [
        '3 is bigger than the top (1), so 3 is the next greater element of index 1. Pop it and record `next[1] = 3`.',
        'The new top is 4, which 3 does not beat. Stop popping and push 3.',
      ],
      lines: [4, 5, 6],
      scene: [inp(2), ans([null, 3, null, null, null], [1]), st([0, 2]), note('1 → 3', 'accent')],
      panel: [
        { label: 'a[i]', sub: 'i = 2', value: 3, hot: true },
        { label: 'next[1]', sub: 'resolved', value: 3 },
        { label: 'stack', sub: 'values, bottom → top', value: '4, 3' },
      ],
    },
    {
      title: 'i = 3: 5 resolves two',
      tag: 'Pop',
      body: [
        '5 beats the top (3): pop, `next[2] = 5`. It also beats the new top (4): pop, `next[0] = 5`. One big value can clear many waiters at once.',
        'The stack is empty, so 5 is pushed.',
      ],
      lines: [4, 5, 6],
      scene: [inp(3), ans([5, 3, 5, null, null], [0, 2]), st([3]), note('3 → 5, 4 → 5', 'accent')],
      panel: [
        { label: 'a[i]', sub: 'i = 3', value: 5, hot: true },
        { label: 'next[2]', sub: 'resolved', value: 5 },
        { label: 'next[0]', sub: 'resolved', value: 5 },
      ],
    },
    {
      title: 'i = 4: push 2',
      tag: 'Push',
      body: ['2 is smaller than the top (5), so it just joins the stack. The scan is over with 5 and 2 still waiting.'],
      lines: [4, 6],
      scene: [inp(4), ans([5, 3, 5, null, null]), st([3, 4])],
      panel: [
        { label: 'a[i]', sub: 'i = 4', value: 2, hot: true },
        { label: 'stack', sub: 'values, bottom → top', value: '5, 2' },
      ],
    },
    {
      title: 'Leftovers get −1',
      tag: 'Finish',
      body: [
        'Anything still on the stack never met a bigger value to its right. Their answers keep the default **−1**: `next[3] = −1` and `next[4] = −1`.',
        'Final answer: `[5, 3, 5, −1, −1]`.',
      ],
      lines: [2, 7],
      scene: [inp(null), ans([5, 3, 5, -1, -1], [3, 4]), st([])],
      panel: [
        { label: 'next', sub: 'answer', value: '5 3 5 −1 −1', hot: true },
      ],
    },
    {
      title: 'Each index moves twice',
      tag: 'Result',
      body: [
        'The inner `while` looks nested, but every index is pushed once and popped at most once. That caps the total work at 2n, so the whole scan is **O(n)** time and O(n) space.',
        'Flip the comparison to find the next smaller element, or scan right to left to find the previous greater one.',
      ],
      lines: [4, 5, 6],
      scene: [inp(null, { tones: { 0: 'blush', 1: 'blush', 2: 'blush', 3: 'blush', 4: 'blush' } }), ans([5, 3, 5, -1, -1]), st([])],
      panel: [
        { label: 'pushes', sub: 'one per index', value: 5 },
        { label: 'pops', sub: 'at most n', value: 3 },
        { label: 'time', sub: 'amortised', value: 'O(n)', hot: true },
      ],
    },
  ],
}
