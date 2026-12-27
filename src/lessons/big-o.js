import { markRaw } from 'vue'
import Scene from '../scenes/BigOScene.vue'

const ALL = ['n2', 'lin', 'log', 'one']

export default {
  scene: markRaw(Scene),
  code: [
    'first(a):',
    '    return a[0]                // O(1)',
    '',
    'halvings(n):',
    '    while n > 1: n ← n / 2     // O(log n)',
    '',
    'total(a):',
    '    for x in a: s ← s + x      // O(n)',
    '',
    'pairs(a):',
    '    for x in a:',
    '        for y in a: check(x, y) // O(n²)',
  ],
  panelTitle: (s) => `Work at n = ${s.n}`,
  panel: (s) => {
    const lg = Math.round(Math.log2(s.n))
    return [
      { label: 'O(1)', sub: 'constant', value: 1, key: 'one' },
      { label: 'O(log n)', sub: 'logarithmic', value: lg, key: 'log' },
      { label: 'O(n)', sub: 'linear', value: s.n, key: 'lin' },
      { label: 'O(n²)', sub: 'quadratic', value: s.n * s.n, key: 'n2' },
    ].map((r) => ({ ...r, hot: s.hot === r.key || (s.input && r.key === 'lin') }))
  },
  steps: [
    {
      title: 'Count the work',
      tag: 'Concept',
      body: [
        'A stopwatch tells you how fast your laptop is, not how good your algorithm is. Instead, count the **basic operations** it performs: reads, comparisons, additions.',
        'Call the size of the input **n**. The row on the stage holds 4 items, so n = 4.',
      ],
      picture: 'A recipe is judged by how many steps it has, not by how quickly one cook chops onions.',
      lines: [7, 8],
      state: { n: 4, show: ['lin'], hot: null, input: true },
    },
    {
      title: 'Let n grow',
      tag: 'Concept',
      body: [
        'Now the input has 8 items. The useful question is not "how long did this run take?" but "how does the work **change** as n gets bigger?"',
        'Big-O answers that question. It keeps the shape of the growth and drops constants and small details.',
      ],
      lines: [7, 8],
      state: { n: 8, show: ['lin'], hot: null, input: true },
    },
    {
      title: 'Four shapes of growth',
      tag: 'Overview',
      body: [
        'Most everyday algorithms land in one of a few families. Even at n = 8 they are far apart: **1, 3, 8 and 64** operations.',
        'Every cube on the stage is one unit of work.',
      ],
      lines: [],
      state: { n: 8, show: ALL, hot: null },
    },
    {
      title: 'O(1): constant',
      tag: 'Constant',
      body: [
        'The cost does not move when n grows. Reading the first element of a list is one step whether the list holds 8 items or 8 billion.',
        'You cannot do better than this.',
      ],
      lines: [1, 2],
      state: { n: 8, show: ALL, hot: 'one' },
    },
    {
      title: 'O(log n): logarithmic',
      tag: 'Logarithmic',
      body: [
        'Each step throws away half of what is left: 8 → 4 → 2 → 1 is **3** halvings.',
        'Doubling n adds only one more step. A million items need about 20.',
      ],
      picture: 'Guessing a number between 1 and 100 when someone answers "higher" or "lower".',
      lines: [4, 5],
      state: { n: 8, show: ALL, hot: 'log' },
    },
    {
      title: 'O(n): linear',
      tag: 'Linear',
      body: [
        'One pass over the input, touching each item once. Twice the data means twice the work.',
        'Summing a list, finding its largest value or copying it are all linear.',
      ],
      lines: [7, 8],
      state: { n: 8, show: ALL, hot: 'lin' },
    },
    {
      title: 'O(n²): quadratic',
      tag: 'Quadratic',
      body: [
        'For every item, look at every item again. Two nested loops over the same input are the usual sign.',
        'Double n and the work grows **four times**. At n = 8 that is already 64 operations.',
      ],
      picture: 'Everyone at a party shaking hands with everyone else.',
      lines: [10, 11, 12],
      state: { n: 8, show: ALL, hot: 'n2' },
    },
  ],
}
