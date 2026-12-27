// Coin change (fewest coins): coins {1, 3, 4}, amount 6.
const coins = [1, 3, 4]
const A = 6
const INF = Infinity
const dp = [0], pick = [0]
for (let a = 1; a <= A; a++) {
  dp[a] = INF
  for (const c of coins) if (c <= a && dp[a - c] + 1 < dp[a]) { dp[a] = dp[a - c] + 1; pick[a] = c }
}
const show = (v) => (v === INF ? '∞' : v)
// options for amount a: [coin, 1 + dp[a − c]]
const opts = (a) => coins.filter((c) => c <= a).map((c) => [c, dp[a - c] + 1])
const optText = (a) => opts(a).map(([c, v]) => `coin ${c}: 1 + dp[${a - c}] = ${v}`).join('; ')

// dp row with cells ≤ upto filled, the rest showing ∞ (unknown yet)
const row = (upto, extra = {}) => ({
  type: 'array', id: 'dp', title: 'dp', at: [0, 150],
  cells: dp.map((v, a) => (a <= upto ? v : { v: '∞', tone: 'ghost' })),
  ...extra,
})
const coinRow = (tones = {}) => ({ type: 'array', id: 'c', title: 'coins', at: [60, -30], cells: coins, index: false, tones })
const look = (a) => opts(a).map(([c]) => ({ i: a - c, label: `−${c}` }))
const lookTones = (a, best) => Object.fromEntries(opts(a).map(([c]) => [a - c, c === best ? 'blush' : 'stone']))

// trace back
const used = []
for (let a = A; a > 0; a -= pick[a]) used.push(pick[a])

export default {
  panelTitle: 'Coins',
  code: [
    'minCoins(coins, A):',
    '    dp[0] ← 0',
    '    dp[1 .. A] ← ∞                  // unknown yet',
    '    for a from 1 to A:',
    '        for c in coins:',
    '            if c ≤ a:',
    '                dp[a] ← min(dp[a], 1 + dp[a − c])',
    '    return dp[A]',
  ],
  steps: [
    {
      title: 'Fewest coins for 6',
      tag: 'Concept',
      body: [
        'We have coins worth 1, 3 and 4 (as many of each as we like) and want to pay exactly **6** with as few coins as possible.',
        'Greedy grabs the biggest coin first: 4 + 1 + 1, three coins. But 3 + 3 uses only two. Greedy is not safe here, so we use DP.',
      ],
      picture: 'Making change at a till where the coin sizes are a bit unusual.',
      lines: [1],
      scene: [coinRow(), row(-1)],
      panel: [
        { label: 'amount', sub: 'to pay', value: A, hot: true },
        { label: 'greedy', sub: '4 + 1 + 1', value: 3 },
      ],
    },
    {
      title: 'One slot per amount',
      tag: 'Base case',
      body: [
        '`dp[a]` = the fewest coins that make amount a. Paying 0 needs **0** coins.',
        'Every other slot starts as ∞, meaning "no way found yet".',
      ],
      lines: [2, 3],
      scene: [coinRow(), row(0, { hot: [0] })],
      panel: [{ label: 'dp[0]', sub: 'nothing to pay', value: 0, hot: true }],
    },
    {
      title: 'Small amounts',
      tag: 'Step',
      body: [
        `Amounts 1 and 2 can only use the 1-coin: dp[1] = 1 + dp[0] = ${dp[1]}, dp[2] = 1 + dp[1] = ${dp[2]}.`,
        'The rule: try each coin as the **last coin**, then add the best answer for what is left.',
      ],
      lines: [4, 5, 6, 7],
      scene: [coinRow({ 0: 'accent' }), row(2, { hot: [2], tones: { 1: 'blush' }, pointers: look(2) })],
      panel: [
        { label: 'dp[1]', sub: 'one 1', value: dp[1] },
        { label: 'dp[2]', sub: '1 + 1', value: dp[2], hot: true },
      ],
    },
    {
      title: 'A bigger coin helps',
      tag: 'Compare',
      body: [
        `Amount 3. ${optText(3)}.`,
        `The 3-coin wins: dp[3] = **${dp[3]}**.`,
      ],
      lines: [5, 6, 7],
      scene: [coinRow({ 1: 'accent' }), row(3, { hot: [3], tones: lookTones(3, pick[3]), pointers: look(3) })],
      panel: opts(3).map(([c, v]) => ({ label: `last ${c}`, sub: `1 + dp[${3 - c}]`, value: v, hot: c === pick[3] })),
    },
    {
      title: 'Try every coin',
      tag: 'Compare',
      body: [
        `Amount 4 is one 4-coin, so dp[4] = ${dp[4]}. Amount 5: ${optText(5)}.`,
        `The minimum is **${dp[5]}**.`,
      ],
      lines: [5, 6, 7],
      scene: [coinRow({ 0: 'accent' }), row(5, { hot: [5], tones: lookTones(5, pick[5]), pointers: look(5) })],
      panel: opts(5).map(([c, v]) => ({ label: `last ${c}`, sub: `1 + dp[${5 - c}]`, value: v, hot: c === pick[5] })),
    },
    {
      title: 'Amount 6',
      tag: 'Compare',
      body: [
        `${optText(6)}.`,
        `Ending with a 3-coin is best: dp[6] = **${dp[6]}**. Greedy’s choice (the 4) gives 3.`,
      ],
      lines: [5, 6, 7],
      scene: [coinRow({ 1: 'accent' }), row(6, { hot: [6], tones: lookTones(6, pick[6]), pointers: look(6) })],
      panel: opts(6).map(([c, v]) => ({ label: `last ${c}`, sub: `1 + dp[${6 - c}]`, value: v, hot: c === pick[6] })),
    },
    {
      title: 'Which coins?',
      tag: 'Trace',
      body: [
        'Remember which coin won at each amount. From 6 the winner was 3, which lands on amount 3. From 3 the winner was 3 again, landing on 0.',
        `So the coins are **${used.join(' + ')}**.`,
      ],
      lines: [7],
      scene: [
        coinRow({ 1: 'mint' }),
        row(A, { tones: { 6: 'mint', 3: 'mint', 0: 'mint' }, pointers: [{ i: 6, label: 'last 3', tone: 'accent' }, { i: 3, label: 'then 3', tone: 'accent' }, { i: 0, label: 'done' }] }),
      ],
      panel: [{ label: 'coins', sub: 'used', value: used.join(' + '), hot: true }],
    },
    {
      title: 'Two coins',
      tag: 'Result',
      body: [
        `The answer is **${dp[A]}** coins. If dp[A] were still ∞, the amount could not be made at all.`,
        'For each of the A amounts we try each of the k coins: **O(A·k)** time and O(A) space.',
      ],
      lines: [8],
      scene: [coinRow(), row(A, { tones: { 6: 'mint' }, pointers: [{ i: 6, label: 'answer', tone: 'accent' }] })],
      panel: [
        { label: 'dp[6]', sub: 'fewest coins', value: dp[A], hot: true },
        { label: 'time', sub: 'amounts × coins', value: 'O(A·k)' },
      ],
    },
  ],
}
