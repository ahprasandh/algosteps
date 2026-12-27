// Tabulation: climbing stairs bottom-up. n = 6, moves of 1 or 2 steps.
const N = 6
const dp = [1, 1]
for (let i = 2; i <= N; i++) dp[i] = dp[i - 1] + dp[i - 2]

// dp row; `upto` = last filled index, `cur` = index being written now
const table = (upto, cur = -1, extra = {}) => ({
  type: 'array', id: 'dp', title: 'dp', at: [0, 140],
  cells: dp.map((v, i) => (i <= upto ? (i === cur ? { v, tone: 'accent' } : v) : { v: '', tone: 'ghost' })),
  ...extra,
})
// a little staircase drawn with raised blocks; step i is hot
const stairs = (hot = -1, tones = {}) => ({
  type: 'array', id: 'st', title: 'stairs', at: [0, -40], index: true,
  cells: dp.map((_, i) => ({ v: '', h: 4 + i * 9, tone: tones[i] || (i === hot ? 'accent' : 'stone') })),
})
const pair = (i) => [{ i: i - 2, label: 'i−2' }, { i: i - 1, label: 'i−1' }, { i, label: 'i', tone: 'accent' }]

export default {
  panelTitle: 'Table',
  code: [
    'climb(n):',
    '    dp ← array of n + 1 slots',
    '    dp[0] ← 1, dp[1] ← 1         // base cases',
    '    for i from 2 to n:',
    '        dp[i] ← dp[i − 1] + dp[i − 2]',
    '    return dp[n]',
  ],
  steps: [
    {
      title: 'Count ways up the stairs',
      tag: 'Concept',
      body: [
        `A staircase has ${N} steps and you climb 1 or 2 at a time. How many different ways reach the top?`,
        'To stand on step i, your last move came from step i − 1 or step i − 2. So **ways(i) = ways(i − 1) + ways(i − 2)**.',
      ],
      picture: 'Filling in a times table row by row, each entry built from ones already written.',
      lines: [1],
      scene: [stairs(N), table(-1)],
      panel: [
        { label: 'n', sub: 'steps', value: N, hot: true },
        { label: 'moves', sub: 'allowed', value: '1, 2' },
      ],
    },
    {
      title: 'Build a table, not a tree',
      tag: 'Idea',
      body: [
        'Memoization starts at the top and recurses down. **Tabulation** goes the other way: start from the smallest cases and fill a table left to right.',
        `We make \`dp\` with ${N + 1} slots, one for each step 0 to ${N}. No recursion, no call stack.`,
      ],
      lines: [2],
      scene: [stairs(), table(-1, -1, { pointers: [{ i: 0, label: 'dp[0]' }, { i: N, label: `dp[${N}]` }] })],
      panel: [{ label: 'slots', sub: 'dp size', value: N + 1, hot: true }],
    },
    {
      title: 'Seed the base cases',
      tag: 'Base case',
      body: [
        'There is exactly one way to be on step 0 (do nothing) and one way to reach step 1 (a single 1-step).',
        'So `dp[0] = 1` and `dp[1] = 1`. Everything else is built from these.',
      ],
      lines: [3],
      scene: [stairs(-1, { 0: 'accent', 1: 'accent' }), table(1, -1, { hot: [0, 1] })],
      panel: [
        { label: 'dp[0]', sub: 'stay put', value: 1, hot: true },
        { label: 'dp[1]', sub: 'one 1-step', value: 1, hot: true },
      ],
    },
    {
      title: 'First real entry',
      tag: 'Step',
      body: [
        `For i = 2, add the two slots behind it: dp[1] + dp[0] = 1 + 1 = **${dp[2]}**.`,
        'Those two ways are 1+1 and 2.',
      ],
      lines: [4, 5],
      scene: [stairs(2), table(2, 2, { pointers: pair(2), tones: { 0: 'blush', 1: 'blush' } })],
      panel: [{ label: 'dp[2]', sub: '1 + 1', value: dp[2], hot: true }],
    },
    {
      title: 'Keep sliding right',
      tag: 'Step',
      body: [
        `i = 3: dp[2] + dp[1] = 2 + 1 = **${dp[3]}**. Both values were already in the table, so this is one addition.`,
        'The order matters: every slot we read is to the left, so it is always filled before we need it.',
      ],
      lines: [4, 5],
      scene: [stairs(3), table(3, 3, { pointers: pair(3), tones: { 1: 'blush', 2: 'blush' } })],
      panel: [{ label: 'dp[3]', sub: '2 + 1', value: dp[3], hot: true }],
    },
    {
      title: 'Fill the rest',
      tag: 'Step',
      body: [
        `The same rule fills dp[4] = 3 + 2 = ${dp[4]} and dp[5] = 5 + 3 = **${dp[5]}**.`,
        'The loop never looks at anything more than two slots back.',
      ],
      lines: [4, 5],
      scene: [stairs(5), table(5, 5, { pointers: pair(5), tones: { 3: 'blush', 4: 'blush' } })],
      panel: [
        { label: 'dp[4]', sub: '3 + 2', value: dp[4] },
        { label: 'dp[5]', sub: '5 + 3', value: dp[5], hot: true },
      ],
    },
    {
      title: 'The top step',
      tag: 'Result',
      body: [
        `dp[6] = 8 + 5 = **${dp[6]}**. There are ${dp[6]} ways to climb ${N} stairs with 1- and 2-steps.`,
        'One pass of n additions: **O(n)** time and O(n) space for the table.',
      ],
      lines: [5, 6],
      scene: [stairs(-1, { [N]: 'mint' }), table(N, -1, { tones: { [N]: 'mint' }, pointers: [{ i: N, label: 'answer', tone: 'accent' }] })],
      panel: [{ label: 'dp[6]', sub: 'ways to the top', value: dp[6], hot: true }],
    },
    {
      title: 'Only two slots matter',
      tag: 'Space',
      body: [
        'Each new entry uses just the previous two. Once a slot is two behind, it is never read again.',
        'Keep only two variables instead of the whole table and space drops to **O(1)**, while time stays O(n).',
      ],
      lines: [5],
      scene: [
        stairs(-1, { [N]: 'mint' }),
        table(N, -1, { tones: { 0: 'dim', 1: 'dim', 2: 'dim', 3: 'dim', 4: 'dim', 5: 'blush', 6: 'mint' }, range: { from: N - 1, to: N, label: 'kept' } }),
      ],
      panel: [
        { label: 'time', sub: 'additions', value: 'O(n)' },
        { label: 'space', sub: 'two variables', value: 'O(1)', hot: true },
      ],
    },
  ],
}
