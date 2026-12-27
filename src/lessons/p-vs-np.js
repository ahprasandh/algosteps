// P vs NP through subset sum: nums [7, 4, 12, 9, 5], target 20. Only answer: {7, 4, 9} (mask 11).
const NUMS = [7, 4, 12, 9, 5]
const nums = (extra = {}) => ({ type: 'array', id: 'n', title: 'nums', cells: NUMS, ...extra })
const target = (tone = 'dark') => [
  { type: 'block', id: 'tgt', at: [300, 60], v: 20, w: 40, h: 22, tone },
  { type: 'text', id: 'tgtT', at: [300, 112], text: 'target', cls: 'idx' },
]
const pickTones = (on, tone) => Object.fromEntries(on.map((i) => [i, tone]))
const mask = (m, tone) => ({
  type: 'array', id: 'm', at: [0, 90], title: 'in?', index: false,
  cells: NUMS.map((_, i) => ({ v: (m >> i) & 1, tone: (m >> i) & 1 ? tone : 'stone' })),
})
// growth towers: checking ~ n steps, searching ~ 2ⁿ subsets (heights not to scale)
const growth = (hot) => [
  { type: 'array', id: 'chk', at: [0, 230], title: 'check', labels: ['n=5', '10', '20', '40'], cells: [5, 10, 20, 40].map((v) => ({ v, h: 6 + v / 4 })), tones: hot ? { 3: 'mint' } : {} },
  { type: 'array', id: 'srch', at: [260, 230], gap: 30, title: 'search', labels: ['n=5', '10', '20', '40'], cells: [['32', 14], ['1K', 40], ['1M', 80], ['1T', 130]].map(([v, h]) => ({ v, h })), tones: hot ? { 3: 'accent' } : {} },
]
// complexity classes as nested slabs
const classes = (extra = []) => [
  { type: 'block', id: 'NP', at: [60, 40], v: '', w: 300, d: 170, h: 6, tone: 'blush' },
  { type: 'text', id: 'NPt', at: [-60, 150], text: 'NP: quick to check', cls: 'ftitle', anchor: 'start' },
  { type: 'block', id: 'P', at: [-10, 20], v: 'P', w: 110, d: 80, h: 14, z: 6, tone: 'stone' },
  { type: 'text', id: 'Pt', at: [-10, 118], text: 'P: quick to solve', cls: 'idx' },
  ...extra,
]

export default {
  panelTitle: 'Subset sum',
  code: [
    'verify(nums, pick, target):        // O(n)',
    '    return sum of nums[i] for i in pick = target',
    'solve(nums, target):               // O(2ⁿ · n)',
    '    for mask from 0 to 2ⁿ − 1:',
    '        pick ← indices whose bit is 1 in mask',
    '        if verify(nums, pick, target): return pick',
    '    return none',
  ],
  steps: [
    {
      title: 'A puzzle with a target',
      tag: 'Concept',
      body: [
        '**Subset sum**: given some numbers and a target, is there a group of them that adds up to exactly the target?',
        'Our numbers are 7, 4, 12, 9, 5 and the target is 20. Take a moment: which ones would you pick?',
      ],
      picture: 'A finished jigsaw is easy to check at a glance; putting it together is the slow part.',
      lines: [3],
      scene: [nums(), ...target()],
      panel: [
        { label: 'n', sub: 'numbers', value: 5 },
        { label: 'target', sub: 'wanted sum', value: 20, hot: true },
      ],
    },
    {
      title: 'Checking is quick',
      tag: 'Verify',
      body: [
        'Suppose a friend claims "7, 4 and 9". You add them: 7 + 4 + 9 = 20. Correct, and it took one pass over the pick.',
        'A wrong claim like "12 and 5" fails just as fast: 17 ≠ 20. Checking a proposed answer is **O(n)**.',
      ],
      lines: [1, 2],
      scene: [nums({ tones: pickTones([0, 1, 3], 'mint') }), ...target('mint')],
      panel: [
        { label: 'claim', sub: 'from a friend', value: '7,4,9' },
        { label: 'sum', sub: '7 + 4 + 9', value: 20, hot: true },
      ],
    },
    {
      title: 'Solving means searching',
      tag: 'Search',
      body: [
        'Without a hint, the obvious method is to try groups. Each number is either **in or out**, so 5 numbers give 2 × 2 × 2 × 2 × 2 = 32 possible groups.',
        'Write each group as 5 bits. Candidate 5 is 1 0 1 0 0: pick 7 and 12, sum 19. Not 20, move on.',
      ],
      lines: [3, 4, 5, 6],
      scene: [nums({ tones: pickTones([0, 2], 'blush') }), mask(5, 'blush'), ...target()],
      panel: [
        { label: 'mask', sub: 'candidate', value: 5 },
        { label: 'sum', sub: '7 + 12', value: 19, hot: true },
        { label: 'total', sub: 'candidates', value: 32 },
      ],
    },
    {
      title: 'Found on try 12',
      tag: 'Search',
      body: [
        'Candidate 11 is 1 1 0 1 0: 7 + 4 + 9 = 20. Counting from candidate 0, that is the **12th** group we tried.',
        'We got lucky. If no group worked we would have to try all 32 before saying no, and each try is itself a check.',
      ],
      lines: [6],
      scene: [nums({ tones: pickTones([0, 1, 3], 'mint') }), mask(11, 'mint'), ...target('mint')],
      panel: [
        { label: 'mask', sub: 'candidate', value: 11 },
        { label: 'sum', sub: '7 + 4 + 9', value: 20, hot: true },
        { label: 'tries', sub: 'out of 32', value: 12 },
      ],
    },
    {
      title: 'The gap explodes',
      tag: 'Growth',
      body: [
        'Checking grows with n: 5, 10, 20, 40 steps. Searching doubles with every extra number: 32, about a thousand, about a million, about a **trillion** groups.',
        'The towers are not to scale; drawn honestly, the last search tower would be billions of times taller than the check tower beside it.',
      ],
      lines: [1, 3],
      scene: [nums(), ...target(), ...growth(true)],
      panel: [
        { label: 'check', sub: 'n = 40', value: 40 },
        { label: 'search', sub: '2⁴⁰ groups', value: '≈ 10¹²', hot: true },
      ],
    },
    {
      title: 'Two families: P and NP',
      tag: 'Classes',
      body: [
        '**P** is the family of problems we can *solve* in polynomial time, like n² or n³ steps: sorting, shortest paths, searching a sorted list.',
        '**NP** is the family where a proposed *yes* answer can be *checked* in polynomial time. Every P problem is in NP, since solving it is one way to check. Subset sum is in NP; nobody knows a fast way to solve it.',
      ],
      lines: [1, 3],
      scene: [...classes([{ type: 'block', id: 'SUM', at: [140, 70], v: 'SUM', w: 46, h: 16, z: 6, tone: 'accent' }])],
      panel: [
        { label: 'P', sub: 'solve fast', value: 'sort' },
        { label: 'NP', sub: 'check fast', value: 'sum', hot: true },
      ],
    },
    {
      title: 'The hardest of NP',
      tag: 'Reduction',
      body: [
        'Many famous NP problems (satisfying a logic formula, colouring a map with 3 colours, planning the shortest tour) can each be **translated** into subset sum, quickly.',
        'So subset sum is **NP-complete**: a fast solver for it would instantly give fast solvers for every problem in NP.',
      ],
      lines: [3],
      scene: [{
        type: 'graph', id: 'g', directed: true,
        nodes: [
          { id: 'SAT', x: 0, y: 0 }, { id: '3COL', x: 0, y: 110 }, { id: 'TOUR', x: 0, y: 220 },
          { id: 'SUM', x: 220, y: 110, tone: 'accent', tag: 'NP-complete', tagTone: 'accent' },
        ],
        edges: [{ from: 'SAT', to: 'SUM' }, { from: '3COL', to: 'SUM' }, { from: 'TOUR', to: 'SUM' }],
      }],
      panel: [
        { label: 'SAT', sub: 'logic formula', value: '→ SUM' },
        { label: '3COL', sub: 'map colouring', value: '→ SUM' },
        { label: 'TOUR', sub: 'shortest tour', value: '→ SUM' },
      ],
    },
    {
      title: 'Is P equal to NP?',
      tag: 'Result',
      body: [
        'Nobody knows. If P = NP, every answer that is quick to check is also quick to find. Most experts believe P ≠ NP, but no one has proved it. Much of modern cryptography quietly relies on it.',
        'For our puzzle: checking a pick is **O(n)**, while the brute-force search is **O(2ⁿ · n)**.',
      ],
      lines: [1, 3],
      scene: [...classes([
        { type: 'block', id: 'SUM', at: [140, 70], v: 'SUM', w: 46, h: 16, z: 6, tone: 'accent' },
        { type: 'tag', id: 'q', at: [-10, 20], z: 20, text: 'P = NP ?', tone: 'accent', dx: -40, dy: -50 },
      ])],
      panel: [
        { label: 'check', sub: 'verify a pick', value: 'O(n)' },
        { label: 'search', sub: 'brute force', value: 'O(2ⁿ·n)', hot: true },
      ],
    },
  ],
}
