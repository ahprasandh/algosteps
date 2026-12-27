// Memoization: fib(5) with base case n ≤ 2, first as a plain recursion tree, then with a memo array.
const N = 5
const fibVals = [0, 1, 1]
for (let i = 3; i <= N; i++) fibVals[i] = fibVals[i - 1] + fibVals[i - 2]

// Plain recursion tree. `cut` lists paths whose children are skipped (memo hits).
// `style(path, n)` returns { tone, tag } overrides.
function fibTree(n, path = 'r', style = () => ({}), cut = new Set()) {
  const s = style(path, n)
  const node = { v: `f${n}`, ...s }
  if (n > 2 && !cut.has(path)) node.children = [fibTree(n - 1, path + 'l', style, cut), fibTree(n - 2, path + 'r', style, cut)]
  return node
}
function countCalls(n, memo = null) {
  if (n <= 2) return 1
  if (memo && memo.has(n)) return 1
  const c = 1 + countCalls(n - 1, memo) + countCalls(n - 2, memo)
  if (memo) memo.add(n)
  return c
}
const naiveCalls = countCalls(N) // 9
const memoCalls = countCalls(N, new Set()) // 7
const naive30 = countCalls(30) // 1,664,079

const tree = (style, cut) => ({ type: 'tree', id: 't', root: fibTree(N, 'r', style, cut), dx: 58, dy: 64 })
// memo array for indices 3..5 (base cases are never stored); `filled` maps index → tone
const memo = (filled = {}, extra = {}) => ({
  type: 'array', id: 'm', title: 'memo', at: [-60, 300], start: 3,
  cells: [3, 4, 5].map((i) => (i in filled ? { v: fibVals[i], tone: filled[i] } : { v: '', tone: 'ghost' })),
  ...extra,
})

// paths in the tree: r=f5, rl=f4, rr=f3 (right), rll=f3 (left), rlr=f2, rlll=f2, rllr=f1, rrl=f2, rrr=f1
export default {
  panelTitle: 'Calls',
  code: [
    'fib(n):',
    '    if n ≤ 2: return 1              // base case',
    '    if memo[n] is filled:',
    '        return memo[n]              // reuse old answer',
    '    memo[n] ← fib(n − 1) + fib(n − 2)',
    '    return memo[n]',
  ],
  steps: [
    {
      title: 'Plain recursive Fibonacci',
      tag: 'Concept',
      body: [
        'Each Fibonacci number is the sum of the two before it, with fib(1) = fib(2) = 1. Written as plain recursion, `fib(5)` calls fib(4) and fib(3), and each of those calls two more.',
        `Drawn out, that is a **recursion tree** with ${naiveCalls} calls just to get the answer 5.`,
      ],
      picture: 'Asking a friend the same question every five minutes because you never wrote the answer down.',
      lines: [1, 2, 5],
      scene: [tree((p) => (p === 'r' ? { tone: 'accent' } : {}))],
      panel: [
        { label: 'calls', sub: 'plain recursion', value: naiveCalls, hot: true },
        { label: 'fib(5)', sub: 'answer', value: fibVals[5] },
      ],
    },
    {
      title: 'The same question, twice',
      tag: 'Repeats',
      body: [
        'Look at the tree: **f3** is solved twice, from scratch both times, and f2 shows up three times.',
        'These are **overlapping subproblems**. The tree does the same work again and again.',
      ],
      lines: [5],
      scene: [
        tree((p, n) => (n === 3 ? { tone: 'accent', tag: 'again' } : n === 2 ? { tone: 'blush' } : {})),
      ],
      panel: [
        { label: 'f3', sub: 'times solved', value: 2, hot: true },
        { label: 'f2', sub: 'times called', value: 3 },
      ],
    },
    {
      title: 'It blows up fast',
      tag: 'Cost',
      body: [
        `Every extra level roughly doubles the tree. fib(30) this way needs **${naive30.toLocaleString('en-US')}** calls, even though there are only 30 different questions.`,
        'Fix: keep a small table, the **memo**, and write each answer down the first time you work it out.',
      ],
      lines: [3, 4],
      scene: [tree(() => ({ tone: 'dim' })), memo()],
      panel: [
        { label: 'fib(30)', sub: 'plain calls', value: '1.66M', hot: true },
        { label: 'distinct', sub: 'questions', value: 30 },
      ],
    },
    {
      title: 'Go down the left side',
      tag: 'Step',
      body: [
        'fib(5) asks fib(4), which asks fib(3), which hits two base cases: f2 = 1 and f1 = 1.',
        'So f3 = 1 + 1 = 2, and before returning it **stores** 2 in `memo[3]`.',
      ],
      lines: [2, 5, 6],
      scene: [
        tree((p) => (p === 'rll' ? { tone: 'accent', tag: '=2' } : ['r', 'rl'].includes(p) ? { tone: 'blush' } : ['rlll', 'rllr'].includes(p) ? { tone: 'dark' } : { tone: 'dim' })),
        memo({ 3: 'accent' }),
      ],
      panel: [
        { label: 'memo[3]', sub: 'just stored', value: 2, hot: true },
        { label: 'calls', sub: 'so far', value: 5 },
      ],
    },
    {
      title: 'Finish fib(4)',
      tag: 'Step',
      body: [
        'Back in f4, the second half is f2, a base case worth 1. So f4 = 2 + 1 = 3.',
        'Write it down too: `memo[4] = 3`.',
      ],
      lines: [5, 6],
      scene: [
        tree((p) => (p === 'rl' ? { tone: 'accent', tag: '=3' } : p === 'r' ? { tone: 'blush' } : ['rll', 'rlll', 'rllr', 'rlr'].includes(p) ? { tone: 'dark' } : { tone: 'dim' })),
        memo({ 3: 'dark', 4: 'accent' }),
      ],
      panel: [
        { label: 'memo[4]', sub: 'just stored', value: 3, hot: true },
        { label: 'calls', sub: 'so far', value: 6 },
      ],
    },
    {
      title: 'A memo hit',
      tag: 'Reuse',
      body: [
        'Now fib(5) needs f3 again. This time `memo[3]` is already filled, so the call returns **2 at once**.',
        'The whole subtree under the second f3 is never built. That is the saving.',
      ],
      lines: [3, 4],
      scene: [
        tree((p) => (p === 'rr' ? { tone: 'mint', tag: 'memo' } : p === 'r' ? { tone: 'blush' } : { tone: 'dark' }), new Set(['rr'])),
        memo({ 3: 'mint', 4: 'dark' }, { pointers: [{ i: 0, label: 'hit', tone: 'accent' }] }),
      ],
      panel: [
        { label: 'f3', sub: 'from memo', value: 2, hot: true },
        { label: 'calls', sub: 'so far', value: 7 },
      ],
    },
    {
      title: 'fib(5) = 5',
      tag: 'Result',
      body: [
        `f5 = 3 + 2 = **5**, stored in \`memo[5]\`. Only ${memoCalls} calls instead of ${naiveCalls}, and the gap widens fast: fib(30) now takes 57 calls, not 1.66 million.`,
        'Each n is computed once, so memoized Fibonacci runs in **O(n)** time and uses O(n) extra space for the memo and the call stack.',
      ],
      lines: [5, 6],
      scene: [
        tree((p) => (p === 'r' ? { tone: 'mint', tag: '=5' } : { tone: 'dark' }), new Set(['rr'])),
        memo({ 3: 'dark', 4: 'dark', 5: 'mint' }),
      ],
      panel: [
        { label: 'fib(5)', sub: 'answer', value: fibVals[5], hot: true },
        { label: 'calls', sub: 'memoized', value: memoCalls },
        { label: 'calls', sub: 'plain', value: naiveCalls },
      ],
    },
  ],
}
