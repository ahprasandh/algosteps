// Priority queues: a to-do list served most-urgent-first, backed by a min-heap of priorities.

const heapTree = (id, a, { at = [0, 0], tones = {}, tags = {}, edges = {}, title, S = 90, dy = 80 } = {}) => {
  const nodes = a.map((v, i) => {
    const d = Math.floor(Math.log2(i + 1)), p = i - (2 ** d - 1), span = 4 * S / 2 ** d
    return { id: 'v' + v, label: v, x: -2 * S + (p + 0.5) * span, y: d * dy, tone: tones[i], tag: tags[i] }
  })
  const es = a.slice(1).map((v, k) => {
    const i = k + 1, par = (i - 1) >> 1
    return { from: 'v' + a[par], to: 'v' + v, tone: edges[i] }
  })
  return { type: 'graph', id, at, nodes, edges: es, title, titleAt: [-2 * S + 20, 10] }
}

const NAME = { 1: 'bug', 2: 'call', 3: 'deploy', 4: 'email', 6: 'review', 8: 'lunch' }
const tree = (a, o = {}) => heapTree('t', a, { title: 'heap', ...o })
const arr = (a, o = {}) => ({ type: 'array', id: 'a', at: [-150, 230], title: 'tasks', cells: a, labels: a.map((v) => NAME[v]), ...o })
const done = (a) => ({ type: 'array', id: 'd', at: [250, -40], title: 'served', cells: a.length ? a : [{ v: '', tone: 'ghost' }], labels: a.map((v) => NAME[v]), tone: 'dark' })

const P0 = [1, 4, 3, 8, 6]
const P1 = [1, 4, 3, 8, 6, 2]
const P2 = [1, 4, 2, 8, 6, 3]
const P3 = [3, 4, 2, 8, 6]
const P4 = [2, 4, 3, 8, 6]
const P5 = [3, 4, 6, 8]

export default {
  panelTitle: 'Priority queue',
  code: [
    'peek(pq):  return pq[0]',
    'insert(pq, task):',
    '    pq.append(task)',
    '    siftUp(pq, pq.length − 1)',
    'extractMin(pq):',
    '    top ← pq[0]',
    '    pq[0] ← pq.removeLast()     // last one fills the hole',
    '    siftDown(pq, 0)',
    '    return top',
  ],
  steps: [
    {
      title: 'Most urgent leaves first',
      tag: 'Concept',
      body: [
        'A **priority queue** hands back the item with the best priority, not the oldest one. Here a smaller number means more urgent.',
        'Five tasks wait: bug 1, email 4, deploy 3, lunch 8, review 6. A min-heap of their priorities is the usual way to store them.',
      ],
      picture: 'A hospital waiting room: the worst injury is seen next, whoever arrived first.',
      lines: [],
      scene: [tree(P0), arr(P0), done([])],
      panel: [
        { label: 'tasks', sub: 'waiting', value: 5 },
        { label: 'rule', sub: 'smaller number', value: 'first' },
      ],
    },
    {
      title: 'Peek at the top',
      tag: 'Peek',
      body: [
        'The heap rule puts the smallest priority at the root, index 0. So the next task to do, bug (1), is always right there.',
        'Looking without removing is **O(1)**.',
      ],
      lines: [1],
      scene: [tree(P0, { tones: { 0: 'accent' }, tags: { 0: 'next' } }), arr(P0, { hot: [0] }), done([])],
      panel: [{ label: 'peek', sub: 'bug', value: 1, hot: true }],
    },
    {
      title: 'A new task arrives',
      tag: 'Insert',
      body: [
        'A phone call with priority 2 comes in. It goes into the next free slot, index 5, as the left child of deploy (3).',
        'That breaks the rule, because 2 < 3.',
      ],
      lines: [2, 3],
      scene: [
        tree(P1, { tones: { 5: 'accent', 2: 'blush' }, tags: { 5: 'new' }, edges: { 5: 'accent' } }),
        arr(P1, { hot: [5], tones: { 2: 'blush' } }),
        done([]),
      ],
      panel: [
        { label: 'call', sub: 'priority', value: 2, hot: true },
        { label: 'slot', sub: 'index', value: 5 },
        { label: 'parent', sub: 'deploy', value: 3 },
      ],
    },
    {
      title: 'Sift the call up',
      tag: 'Swap',
      body: [
        '**Sift-up**: call (2) swaps with deploy (3). Its new parent is bug (1), and 1 < 2, so it stops.',
        'The call is now second in line, without touching email, lunch or review.',
      ],
      lines: [4],
      scene: [
        tree(P2, { tones: { 2: 'accent', 0: 'blush' }, edges: { 2: 'accent' } }),
        arr(P2, { hot: [2], tones: { 0: 'blush' } }),
        done([]),
      ],
      panel: [
        { label: 'call', sub: 'now at index', value: 2, hot: true },
        { label: 'swaps', sub: 'one level up', value: 1 },
      ],
    },
    {
      title: 'Take the top task',
      tag: 'Extract',
      body: [
        'Time to work: **extract-min** removes bug (1) from the root. That leaves a hole at the top.',
        'To keep the tree complete, the last task, deploy (3), is moved into the hole.',
      ],
      lines: [5, 6, 7],
      scene: [
        tree(P3, { tones: { 0: 'accent' }, tags: { 0: 'moved up' } }),
        arr(P3, { hot: [0] }),
        done([1]),
      ],
      panel: [
        { label: 'served', sub: 'bug', value: 1, hot: true },
        { label: 'root', sub: 'deploy', value: 3 },
      ],
    },
    {
      title: 'Sift deploy down',
      tag: 'Swap',
      body: [
        'deploy (3) is now bigger than one of its children. **Sift-down** swaps it with the smaller child, call (2).',
        'At index 2 deploy has no children, so it stops. The call is on top, ready to be served.',
      ],
      lines: [8],
      scene: [
        tree(P4, { tones: { 2: 'accent', 0: 'blush' }, tags: { 0: 'next' }, edges: { 2: 'accent' } }),
        arr(P4, { hot: [2], tones: { 0: 'blush' } }),
        done([1]),
      ],
      panel: [
        { label: 'root', sub: 'call', value: 2, hot: true },
        { label: 'deploy', sub: 'now at index', value: 2 },
      ],
    },
    {
      title: 'And the next one',
      tag: 'Extract',
      body: [
        'Extract again: call (2) is served. review (6) fills the root, then sinks below deploy (3), the smaller child.',
        'Tasks come out in priority order 1, 2, 3, … even though they were never fully sorted.',
      ],
      lines: [5, 6, 7, 8, 9],
      scene: [
        tree(P5, { tones: { 0: 'blush', 2: 'accent' }, tags: { 0: 'next' }, edges: { 2: 'accent' } }),
        arr(P5, { hot: [2], tones: { 0: 'blush' } }),
        done([1, 2]),
      ],
      panel: [
        { label: 'served', sub: 'bug, call', value: 2 },
        { label: 'next', sub: 'deploy', value: 3, hot: true },
        { label: 'waiting', sub: 'tasks', value: 4 },
      ],
    },
    {
      title: 'What each operation costs',
      tag: 'Result',
      body: [
        'peek is **O(1)**. insert and extract-min each walk one path between the root and a leaf, so they are **O(log n)**.',
        'A sorted list would make extract O(1) but insert O(n). The heap keeps both cheap, using O(n) space for n tasks.',
      ],
      lines: [1, 4, 8],
      scene: [tree(P5, { tones: { 0: 'mint' }, tags: { 0: 'next' } }), arr(P5, { tones: { 0: 'mint' } }), done([1, 2])],
      panel: [
        { label: 'peek', sub: 'look at root', value: 'O(1)' },
        { label: 'insert', sub: 'sift up', value: 'O(log n)', hot: true },
        { label: 'extract', sub: 'sift down', value: 'O(log n)', hot: true },
      ],
    },
  ],
}
