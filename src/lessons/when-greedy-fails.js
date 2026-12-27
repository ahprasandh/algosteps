// Labels under greedy/best cells (→2) show the amount still left to pay.
// Coin change with coins {1, 3, 4} and amount 6: greedy uses 3 coins, the best answer uses 2.
const coins = (extra = {}) => ({ type: 'array', id: 'coins', title: 'coins', cells: [1, 3, 4], index: false, ...extra })
const greedy = (vals, extra = {}) => ({
  type: 'array', id: 'greedy', title: 'greedy', at: [0, 120],
  cells: vals, labels: vals.map((_, i) => `→${6 - vals.slice(0, i + 1).reduce((a, b) => a + b, 0)}`), ...extra,
})
const best = (vals, extra = {}) => ({
  type: 'array', id: 'best', title: 'best', at: [0, 230],
  cells: vals, labels: vals.map((_, i) => `→${6 - vals.slice(0, i + 1).reduce((a, b) => a + b, 0)}`), ...extra,
})
const dp = (extra = {}) => ({ type: 'array', id: 'dp', title: 'fewest', at: [300, 20], cells: [0, 1, 2, 1, 1, 2, 2], ...extra })

export default {
  panelTitle: 'Make 6',
  code: [
    'greedyChange(amount, coins):',
    '    count ← 0',
    '    while amount > 0:',
    '        c ← largest coin ≤ amount',
    '        amount ← amount − c',
    '        count ← count + 1',
    '    return count',
    '// a safe fix: dynamic programming',
    'fewest[0] ← 0',
    'for x from 1 to amount:',
    '    fewest[x] ← 1 + min(fewest[x − c] for coins c ≤ x)',
  ],
  steps: [
    {
      title: 'Pay 6 with few coins',
      tag: 'Concept',
      body: [
        'We have coins worth 1, 3 and 4, as many of each as we like. Pay exactly **6** using as few coins as possible.',
        'A greedy algorithm makes the choice that looks best right now and never takes it back. Let us see if that is enough here.',
      ],
      picture: 'A cashier counting out change, always reaching for the biggest coin first.',
      lines: [1, 2],
      scene: [coins(), greedy([])],
      panel: [
        { label: 'amount', sub: 'to pay', value: 6 },
        { label: 'coins', sub: 'available', value: '1, 3, 4' },
      ],
    },
    {
      title: 'Grab the biggest coin',
      tag: 'Greedy',
      body: ['The largest coin that fits into 6 is **4**. Take it. Now 2 is left to pay.'],
      lines: [3, 4, 5, 6],
      scene: [coins({ hot: [2] }), greedy([4], { hot: [0] })],
      panel: [{ label: 'left', sub: 'still to pay', value: 2, hot: true }, { label: 'count', sub: 'coins used', value: 1 }],
    },
    {
      title: 'Only 1s fit now',
      tag: 'Greedy',
      body: ['4 and 3 are both bigger than 2, so the biggest coin that fits is **1**. Take it; 1 is left.'],
      lines: [3, 4, 5, 6],
      scene: [coins({ hot: [0], tones: { 1: 'dim', 2: 'dim' } }), greedy([4, 1], { hot: [1] })],
      panel: [{ label: 'left', sub: 'still to pay', value: 1, hot: true }, { label: 'count', sub: 'coins used', value: 2 }],
    },
    {
      title: 'Greedy says 3 coins',
      tag: 'Greedy',
      body: ['One more 1 finishes the job. Greedy paid 4 + 1 + 1 = 6 with **3 coins**.'],
      lines: [3, 4, 5, 6, 7],
      scene: [coins({ hot: [0], tones: { 1: 'dim', 2: 'dim' } }), greedy([4, 1, 1], { hot: [2] })],
      panel: [{ label: 'left', sub: 'still to pay', value: 0 }, { label: 'count', sub: 'greedy coins', value: 3, hot: true }],
    },
    {
      title: 'But 3 + 3 also works',
      tag: 'Counterexample',
      body: [
        'Two 3s make 6 as well. That is **2 coins**, fewer than greedy found.',
        'One small input where the rule gives a worse answer is enough to prove the rule is not always correct.',
      ],
      lines: [7],
      scene: [coins({ hot: [1] }), greedy([4, 1, 1], { tone: 'dim' }), best([3, 3], { tones: { 0: 'mint', 1: 'mint' } })],
      panel: [{ label: 'greedy', sub: 'coins', value: 3 }, { label: 'best', sub: 'coins', value: 2, hot: true }],
    },
    {
      title: 'Where it went wrong',
      tag: 'Why',
      body: [
        'Taking 4 first looked best, but it left 2, which only 1s can pay. Greedy never goes back to rethink that first pick.',
        'Greedy is only correct when you can prove the **greedy-choice property**: some best answer always starts with the greedy pick. Coins 1, 5, 10, 25 have it; 1, 3, 4 do not.',
      ],
      lines: [4],
      scene: [coins({ hot: [2] }), greedy([4, 1, 1], { tones: { 0: 'accent', 1: 'dim', 2: 'dim' } }), best([3, 3], { tones: { 0: 'mint', 1: 'mint' } })],
      panel: [{ label: 'first pick', sub: 'greedy', value: 4, hot: true }, { label: 'first pick', sub: 'best', value: 3 }],
    },
    {
      title: 'The safe fix',
      tag: 'Fix',
      body: [
        'Instead of trusting one choice, try every last coin. `fewest[x]` is the fewest coins for amount x, built from 0 upward.',
        'fewest[6] = 1 + min(fewest[5], fewest[3], fewest[2]) = 1 + min(2, 1, 2) = **2**, reached through 3.',
      ],
      lines: [9, 10, 11],
      scene: [coins(), greedy([4, 1, 1], { tone: 'dim' }), best([3, 3], { tones: { 0: 'mint', 1: 'mint' } }), dp({ hot: [6], tones: { 2: 'blush', 3: 'blush', 5: 'blush' } })],
      panel: [
        { label: 'fewest[5]', sub: 'then a 1', value: 2 },
        { label: 'fewest[3]', sub: 'then a 3', value: 1 },
        { label: 'fewest[2]', sub: 'then a 4', value: 2 },
        { label: 'fewest[6]', sub: 'answer', value: 2, hot: true },
      ],
    },
    {
      title: 'Fast vs. always right',
      tag: 'Result',
      body: [
        'Greedy needed just a few quick picks, but it was wrong. The table costs **O(amount × k)** for k coin types and is always right.',
        'Lesson: a greedy algorithm needs a proof. Without one, look for a counterexample first.',
      ],
      lines: [7, 11],
      scene: [coins(), greedy([4, 1, 1], { tone: 'dim' }), best([3, 3], { tones: { 0: 'mint', 1: 'mint' } }), dp({ tones: { 6: 'mint' } })],
      panel: [
        { label: 'greedy', sub: '3 coins, fast', value: 'wrong' },
        { label: 'table', sub: '2 coins', value: 'right', hot: true },
        { label: 'time', sub: 'table', value: 'O(6 × 3)' },
      ],
    },
  ],
}
