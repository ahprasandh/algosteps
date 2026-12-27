// Interval scheduling: keep the meeting that ends first, skip anything that overlaps it.
// Rows are meetings (already sorted by end time), columns are hours 0–7.
const T = 8
const meets = [
  { k: 'A', s: 0, e: 2 },
  { k: 'B', s: 1, e: 4 },
  { k: 'C', s: 3, e: 5 },
  { k: 'D', s: 4, e: 7 },
  { k: 'E', s: 5, e: 8 },
  { k: 'F', s: 0, e: 8 },
]

// tones: { A: 'dark', B: 'dim', ... }  room: letters booked per hour
const chart = (tones = {}) => ({
  type: 'grid', id: 'g', title: 'meetings',
  colLabels: Array.from({ length: T }, (_, i) => i),
  rowLabels: meets.map((m) => `${m.k} ${m.s}–${m.e}`),
  rows: meets.map((m) =>
    Array.from({ length: T }, (_, c) =>
      c >= m.s && c < m.e
        ? { v: c === m.s ? m.k : '', tone: tones[m.k] || 'stone', h: tones[m.k] === 'dark' ? 14 : 8 }
        : { skip: true },
    ),
  ),
})
const room = (booked = [], free = null) => {
  const cells = Array.from({ length: T }, () => ({ v: '', tone: 'ghost' }))
  booked.forEach((k) => {
    const m = meets.find((x) => x.k === k)
    for (let c = m.s; c < m.e; c++) cells[c] = { v: c === m.s ? k : '', tone: 'dark' }
  })
  return {
    type: 'array', id: 'room', title: 'room', at: [-234, 135], cell: 30, gap: 4, index: false, cells,
    pointers: free === null ? [] : [{ i: Math.min(free, T - 1), label: free >= T ? 'full at 8' : `free from ${free}`, tone: 'accent' }],
  }
}

export default {
  panelTitle: 'Schedule',
  code: [
    'schedule(meetings):',
    '    sort meetings by end time',
    '    chosen ← [], freeAt ← 0',
    '    for m in meetings:',
    '        if m.start ≥ freeAt:        // fits after the last pick',
    '            chosen.add(m)',
    '            freeAt ← m.end',
    '        // else: overlaps, skip it',
    '    return chosen',
  ],
  steps: [
    {
      title: 'One room, many requests',
      tag: 'Concept',
      body: [
        'Six meetings want the same room between hour 0 and hour 8. Two meetings that overlap cannot both happen.',
        'Goal: book **as many meetings as possible**. We do not care how long they are, only how many fit.',
      ],
      picture: 'A single meeting room and a stack of booking requests on the desk.',
      lines: [1],
      scene: [chart(), room()],
      panel: [
        { label: 'requests', sub: 'meetings A–F', value: 6 },
        { label: 'hours', sub: 'room open', value: '0–8' },
      ],
    },
    {
      title: 'A tempting rule that fails',
      tag: 'Pitfall',
      body: [
        '"Take whatever starts first" grabs F, which starts at 0. But F runs until 8 and blocks every other meeting.',
        'That rule books **1** meeting. The choice of rule matters.',
      ],
      lines: [1],
      scene: [chart({ F: 'accent', A: 'dim', B: 'dim', C: 'dim', D: 'dim', E: 'dim' }), room()],
      panel: [{ label: 'booked', sub: 'start-first rule', value: 1, hot: true }],
    },
    {
      title: 'Sort by end time',
      tag: 'Greedy rule',
      body: [
        'Better rule: always take the meeting that **ends earliest**. It leaves the most room for everything after it.',
        'The rows are already sorted by end time: A ends at 2, then B at 4, C at 5, D at 7, E and F at 8.',
      ],
      lines: [2, 3],
      scene: [chart({ A: 'accent' }), room([], 0)],
      panel: [
        { label: 'freeAt', sub: 'room free from', value: 0, hot: true },
        { label: 'chosen', sub: 'so far', value: '—' },
      ],
    },
    {
      title: 'Take A',
      tag: 'Pick',
      body: ['A starts at 0 and the room is free from 0, so it fits. Book it. The room is now free from hour **2**.'],
      lines: [5, 6, 7],
      scene: [chart({ A: 'dark' }), room(['A'], 2)],
      panel: [
        { label: 'freeAt', sub: 'room free from', value: 2, hot: true },
        { label: 'chosen', sub: 'so far', value: 'A' },
      ],
    },
    {
      title: 'Skip B, take C',
      tag: 'Compare',
      body: [
        'B starts at 1, but the room is busy until 2: **overlap**, skip it.',
        'C starts at 3 ≥ 2, so it fits. Book it; the room is free from **5**.',
      ],
      lines: [5, 6, 7, 8],
      scene: [chart({ A: 'dark', B: 'dim', C: 'dark' }), room(['A', 'C'], 5)],
      panel: [
        { label: 'freeAt', sub: 'room free from', value: 5, hot: true },
        { label: 'chosen', sub: 'so far', value: 'A, C' },
      ],
    },
    {
      title: 'Skip D, take E',
      tag: 'Compare',
      body: [
        'D starts at 4 < 5: skip. E starts at 5, exactly when C finishes, so it fits.',
        'After E the room is booked until **8**.',
      ],
      lines: [5, 6, 7, 8],
      scene: [chart({ A: 'dark', B: 'dim', C: 'dark', D: 'dim', E: 'dark' }), room(['A', 'C', 'E'], 8)],
      panel: [
        { label: 'freeAt', sub: 'room free from', value: 8, hot: true },
        { label: 'chosen', sub: 'so far', value: 'A, C, E' },
      ],
    },
    {
      title: 'Skip F, done',
      tag: 'Result',
      body: [
        'F starts at 0 < 8, so it is skipped too. Final schedule: **A, C, E**, three meetings, and no schedule can fit more.',
        'Why it is safe: swapping any optimal first pick for the earliest-ending one never makes room for fewer meetings.',
      ],
      lines: [9],
      scene: [chart({ A: 'mint', B: 'dim', C: 'mint', D: 'dim', E: 'mint', F: 'dim' }), room(['A', 'C', 'E'])],
      panel: [{ label: 'booked', sub: 'end-first rule', value: 3, hot: true }],
    },
    {
      title: 'What it costs',
      tag: 'Cost',
      body: [
        'Sorting takes **O(n log n)**; the single pass after it is O(n). One sort and one scan, and the answer is optimal.',
      ],
      lines: [2, 4],
      scene: [chart({ A: 'dark', B: 'dim', C: 'dark', D: 'dim', E: 'dark', F: 'dim' }), { ...room(['A', 'C', 'E']), range: { from: 0, to: 7, label: '3 booked' } }],
      panel: [
        { label: 'time', sub: 'sort + scan', value: 'n log n' },
        { label: 'space', sub: 'chosen list', value: 'O(n)' },
      ],
    },
  ],
}
