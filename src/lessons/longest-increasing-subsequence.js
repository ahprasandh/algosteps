// Longest increasing subsequence, O(n²) DP, then the patience / binary-search speedup.
const a = [5, 2, 8, 6, 3, 6, 9, 7]
const n = a.length
const dp = Array(n).fill(1), prev = Array(n).fill(-1)
for (let i = 0; i < n; i++)
  for (let j = 0; j < i; j++)
    if (a[j] < a[i] && dp[j] + 1 > dp[i]) { dp[i] = dp[j] + 1; prev[i] = j }
const best = Math.max(...dp)
const end = dp.indexOf(best)
const chain = []
for (let k = end; k >= 0; k = prev[k]) chain.unshift(k)

// patience "tails": tails[k] = smallest possible last value of an increasing run of length k + 1
const tails = []
for (const x of a) {
  let lo = 0, hi = tails.length
  while (lo < hi) { const m = (lo + hi) >> 1; if (tails[m] < x) lo = m + 1; else hi = m }
  tails[lo] = x
}

const arr = (extra = {}) => ({ type: 'array', id: 'a', title: 'a', cells: a, ...extra })
// dp row filled for indices ≤ upto
const dpRow = (upto, extra = {}) => ({
  type: 'array', id: 'dp', title: 'dp', at: [0, 150], index: false,
  cells: dp.map((v, i) => (i <= upto ? v : { v: '', tone: 'ghost' })),
  ...extra,
})
// at step i: smaller earlier values are blush, the winning predecessor is accent-ish (dark)
const look = (i) => {
  const t = {}
  for (let j = 0; j < i; j++) t[j] = a[j] < a[i] ? (j === prev[i] ? 'blush' : 'stone') : 'dim'
  return t
}
const smaller = (i) => a.slice(0, i).filter((x) => x < a[i])

export default {
  panelTitle: 'LIS',
  code: [
    'lis(a):',
    '    dp[i] ← 1 for every i           // each value alone',
    '    for i from 1 to n − 1:',
    '        for j from 0 to i − 1:',
    '            if a[j] < a[i]:',
    '                dp[i] ← max(dp[i], dp[j] + 1)',
    '    return max(dp)',
  ],
  steps: [
    {
      title: 'Pick a rising run',
      tag: 'Concept',
      body: [
        `From ${a.join(', ')}, keep some values (in their original order) so that each is bigger than the last. How long can that run be?`,
        'The kept values do not need to be next to each other. That is what makes it a **subsequence**.',
      ],
      picture: 'Choosing stepping stones across a river where each stone must be higher than the one before.',
      lines: [1],
      scene: [arr(), dpRow(-1)],
      panel: [{ label: 'n', sub: 'values', value: n, hot: true }],
    },
    {
      title: 'Every value starts at 1',
      tag: 'Base case',
      body: [
        '`dp[i]` = the length of the longest rising run that **ends exactly at** index i.',
        'Any value on its own is a run of length 1, so every slot starts at 1.',
      ],
      lines: [2],
      scene: [arr(), { ...dpRow(n - 1), cells: dp.map(() => 1), tone: 'blush' }],
      panel: [{ label: 'dp[i]', sub: 'starting value', value: 1, hot: true }],
    },
    {
      title: 'Extend a shorter run',
      tag: 'Step',
      body: [
        `At i = 2 the value is ${a[2]}. Earlier values ${smaller(2).join(' and ')} are both smaller, and each ends a run of length 1.`,
        `Tack ${a[2]} onto either: dp[2] = 1 + 1 = **${dp[2]}**.`,
      ],
      lines: [4, 5, 6],
      scene: [arr({ hot: [2], tones: { 0: 'blush', 1: 'blush' } }), dpRow(2, { hot: [2] })],
      panel: [{ label: 'dp[2]', sub: `ends at ${a[2]}`, value: dp[2], hot: true }],
    },
    {
      title: 'Skip bigger values',
      tag: 'Compare',
      body: [
        `At i = 4 the value is ${a[4]}. Only ${smaller(4).join(', ')} is smaller; 5, 8 and 6 are too big to come before it (faded).`,
        `So dp[4] = dp[1] + 1 = **${dp[4]}**.`,
      ],
      lines: [5, 6],
      scene: [arr({ hot: [4], tones: look(4) }), dpRow(4, { hot: [4] })],
      panel: [{ label: 'dp[4]', sub: `ends at ${a[4]}`, value: dp[4], hot: true }],
    },
    {
      title: 'Pick the best predecessor',
      tag: 'Compare',
      body: [
        `At i = 5 (value ${a[5]}), the smaller earlier values are ${smaller(5).join(', ')}. The best of them is 3 with dp = 2.`,
        `So dp[5] = 2 + 1 = **${dp[5]}**: the run 2, 3, 6. The earlier 6 does not count, since equal is not rising.`,
      ],
      lines: [4, 5, 6],
      scene: [arr({ hot: [5], tones: look(5) }), dpRow(5, { hot: [5], tones: { 4: 'blush' } })],
      panel: [{ label: 'dp[5]', sub: '2 + 1', value: dp[5], hot: true }],
    },
    {
      title: 'Finish the row',
      tag: 'Step',
      body: [
        `9 builds on the 6 at index 5: dp[6] = **${dp[6]}**. 7 also builds on that 6, so dp[7] = ${dp[7]}.`,
      ],
      lines: [4, 5, 6],
      scene: [arr({ hot: [6, 7], tones: { 5: 'blush' } }), dpRow(7, { hot: [6, 7], tones: { 5: 'blush' } })],
      panel: [
        { label: 'dp[6]', sub: 'ends at 9', value: dp[6], hot: true },
        { label: 'dp[7]', sub: 'ends at 7', value: dp[7] },
      ],
    },
    {
      title: 'Read off the answer',
      tag: 'Result',
      body: [
        `The largest entry is **${best}**. If we also remember who each value extended, we can walk back from 9: ${chain.map((k) => a[k]).join(', ')}.`,
        'Two nested loops over n values: **O(n²)** time, O(n) space.',
      ],
      lines: [7],
      scene: [
        arr({ tones: Object.fromEntries(chain.map((k) => [k, 'mint'])) }),
        dpRow(7, { tones: Object.fromEntries(chain.map((k) => [k, 'mint'])), pointers: [{ i: end, label: 'max', tone: 'accent' }] }),
      ],
      panel: [
        { label: 'length', sub: 'longest run', value: best, hot: true },
        { label: 'run', sub: 'one example', value: chain.map((k) => a[k]).join(' ') },
      ],
    },
    {
      title: 'Faster: keep the tails',
      tag: 'Speedup',
      body: [
        'A cleverer method keeps `tails[k]`: the smallest value that can end a rising run of length k + 1. For each new value, **binary search** tails for the first entry not smaller than it, and replace it (or append).',
        `On our input tails ends as ${tails.join(', ')}, length ${tails.length}. Each value costs O(log n), so the whole thing is **O(n log n)**. This is the "patience sorting" trick.`,
      ],
      lines: [7],
      scene: [arr(), { type: 'array', id: 'tails', title: 'tails', at: [0, 150], cells: tails, tones: { [tails.length - 1]: 'accent' } }],
      panel: [
        { label: 'tails', sub: 'length', value: tails.length, hot: true },
        { label: 'time', sub: 'binary search', value: 'O(n log n)' },
      ],
    },
  ],
}
