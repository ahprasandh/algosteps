import { markRaw } from 'vue'
import Scene from '../scenes/DivideScene.vue'

export default {
  scene: markRaw(Scene),
  code: [
    'sum(a):',
    '    if length(a) = 1: return a[0]   // base case',
    '    mid ← length(a) / 2',
    '    left  ← sum(a[0 .. mid])         // divide',
    '    right ← sum(a[mid .. end])',
    '    return left + right              // combine',
  ],
  panelTitle: () => 'Levels',
  panel: (s) =>
    Array.from({ length: s.levels }, (_, L) => ({
      label: `Level ${L}`,
      sub: `${1 << L} × size ${8 >> L}`,
      value: 1 << L,
      hot: s.active === L,
    })),
  steps: [
    {
      title: 'One big problem',
      tag: 'Concept',
      body: [
        'Add up eight numbers. A single loop would do, but we will use the pattern behind merge sort, quicksort and many others: **divide and conquer**.',
      ],
      picture: 'Splitting a pile of exams between two helpers, who each split their half again.',
      lines: [1],
      state: { levels: 1, active: 0, sums: [] },
    },
    {
      title: 'Divide',
      tag: 'Divide',
      body: ['Cut the list in half. Each half is the same problem, only smaller.'],
      lines: [3, 4, 5],
      state: { levels: 2, active: 1, sums: [] },
    },
    {
      title: 'Divide again',
      tag: 'Divide',
      body: ['Keep cutting: halves of 4 become pairs of 2.'],
      lines: [3, 4, 5],
      state: { levels: 3, active: 2, sums: [] },
    },
    {
      title: 'Stop at the base case',
      tag: 'Base case',
      body: [
        'A list with one number is already solved: its sum is that number.',
        'Reaching it took log₂ 8 = **3** cuts.',
      ],
      lines: [2],
      state: { levels: 4, active: 3, sums: [] },
    },
    {
      title: 'Conquer: combine pairs',
      tag: 'Combine',
      body: ['Now climb back up. Each pair adds its two answers: **11, 7, 8, 10**.'],
      lines: [6],
      state: { levels: 4, active: 2, sums: [2] },
    },
    {
      title: 'Combine the halves',
      tag: 'Combine',
      body: ['11 + 7 = 18 on the left, 8 + 10 = 18 on the right.'],
      lines: [6],
      state: { levels: 4, active: 1, sums: [2, 1] },
    },
    {
      title: 'The answer',
      tag: 'Result',
      body: [
        'The two halves join into **36**.',
        'There are about log n levels, and each level touches all n numbers once in total. That counting trick is how merge sort gets O(n log n).',
      ],
      lines: [6],
      state: { levels: 4, active: 0, sums: [2, 1, 0] },
    },
  ],
}
