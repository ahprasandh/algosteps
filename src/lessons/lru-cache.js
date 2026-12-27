// LRU cache with capacity 3: a hash map from key to node, plus a doubly linked list ordered by recency.
// The map is drawn as 4 buckets (A→0, B→1, C→2, D→3); the list runs newest (front) → oldest (back).
const node = (k, val, tone, extra = {}) => ({ v: `${k}:${val}`, id: k, tone, ...extra })
const VALS = { A: 1, B: 2, C: 3, D: 4 }
const SLOT = { A: 0, B: 1, C: 2, D: 3 }

function scene(order, { inMap = order, hotKey = null, hotSlot = null, nodeTone = {}, mapTone = {}, extra = [], ptr = true } = {}) {
  const buckets = [[], [], [], []]
  inMap.forEach((k) => buckets[SLOT[k]].push({ v: k, tone: mapTone[k] || (k === hotKey ? 'accent' : undefined) }))
  const nodes = [...order.map((k) => node(k, VALS[k], nodeTone[k] || (k === hotKey ? 'accent' : undefined))), ...extra]
  const n = order.length
  const links = order.slice(0, -1).map((_, i) => ({ from: i, to: i + 1 }))
  return [
    { type: 'buckets', id: 'map', title: 'map', at: [0, 0], buckets, hot: hotSlot === null ? [] : [hotSlot] },
    {
      type: 'list', id: 'L', title: 'list', at: [-60, 230], double: true, gap: 60, rowGap: 120, nodes, links,
      pointers: ptr && n ? [{ i: 0, label: 'newest' }, { i: n - 1, label: 'oldest' }] : [],
    },
  ]
}

export default {
  panelTitle: 'Cache (capacity 3)',
  code: [
    'get(key):',
    '    if key not in map: return −1',
    '    node ← map[key];  moveToFront(node)',
    '    return node.value',
    'put(key, value):',
    '    if size = capacity:',
    '        old ← list.back;  unlink(old);  delete map[old.key]',
    '    node ← new node(key, value)',
    '    addToFront(node);  map[key] ← node',
  ],
  steps: [
    {
      title: 'Keep what was used lately',
      tag: 'Concept',
      body: [
        'A cache holds only a few entries. When it is full and something new arrives, an **LRU** (least recently used) cache throws out the entry nobody has touched for the longest time.',
        'Ours holds 3 entries. We have stored A:1, then B:2, then C:3, so C is the newest and A the oldest.',
      ],
      picture: 'A small desk with room for three books: the one you have not opened for longest goes back to the shelf.',
      lines: [5, 9],
      scene: scene(['C', 'B', 'A']),
      panel: [
        { label: 'size', sub: 'entries stored', value: 3 },
        { label: 'newest', sub: 'list front', value: 'C' },
        { label: 'oldest', sub: 'list back', value: 'A' },
      ],
    },
    {
      title: 'Two structures, one job each',
      tag: 'get',
      body: [
        'The **hash map** answers "where is key B?" in O(1): it stores a pointer straight to B’s list node.',
        'The **doubly linked list** remembers the order of use. Call `get(B)`: the map finds the node holding B:2, so we can return 2.',
      ],
      lines: [1, 3, 4],
      scene: scene(['C', 'B', 'A'], { hotKey: 'B', hotSlot: 1 }),
      panel: [
        { label: 'get(B)', sub: 'found via map', value: 2, hot: true },
        { label: 'map[B]', sub: 'points to', value: 'B:2' },
      ],
    },
    {
      title: 'Touching B moves it to front',
      tag: 'get',
      body: [
        'Using B makes it the most recent, so its node is unlinked from the middle and re-added at the front.',
        'Because the list is doubly linked, both moves are a few pointer writes: **O(1)**. The order is now B, C, A.',
      ],
      lines: [3],
      scene: scene(['B', 'C', 'A'], { hotKey: 'B' }),
      panel: [
        { label: 'newest', sub: 'list front', value: 'B', hot: true },
        { label: 'oldest', sub: 'list back', value: 'A' },
      ],
    },
    {
      title: 'put(D) on a full cache',
      tag: 'put',
      body: [
        'Now `put(D, 4)`. The cache already holds 3 entries, so one must go.',
        'The victim is whatever sits at the **back** of the list: A, untouched since it was stored.',
      ],
      lines: [5, 6],
      scene: scene(['B', 'C', 'A'], { nodeTone: { A: 'accent' }, mapTone: { A: 'blush' }, hotSlot: 0 }),
      panel: [
        { label: 'size', sub: 'at capacity', value: 3, hot: true },
        { label: 'evict', sub: 'list back', value: 'A' },
      ],
    },
    {
      title: 'Evict A from both',
      tag: 'Evict',
      body: [
        'Unlink A from the back of the list and delete key A from the map. The list node stores its own key, so we know which map entry to remove.',
        'Both removals are **O(1)**. The cache now holds B and C.',
      ],
      lines: [7],
      scene: scene(['B', 'C'], { inMap: ['B', 'C'], hotSlot: 0, extra: [node('A', 1, 'dim', { pos: 2.2, row: 0.7 })] }),
      panel: [
        { label: 'removed', sub: 'from list and map', value: 'A', hot: true },
        { label: 'size', sub: 'entries stored', value: 2 },
      ],
    },
    {
      title: 'Add D at the front',
      tag: 'put',
      body: [
        'Make a node D:4, add it at the front of the list, and store `map[D]` pointing at it.',
        'The order is D, B, C. If another new key arrives, C will be the one to leave.',
      ],
      lines: [8, 9],
      scene: scene(['D', 'B', 'C'], { inMap: ['B', 'C', 'D'], hotKey: 'D', hotSlot: 3 }),
      panel: [
        { label: 'newest', sub: 'list front', value: 'D', hot: true },
        { label: 'oldest', sub: 'list back', value: 'C' },
        { label: 'size', sub: 'entries stored', value: 3 },
      ],
    },
    {
      title: 'A miss: get(A)',
      tag: 'get',
      body: [
        '`get(A)` checks the map. Bucket 0 is empty because A was evicted, so the answer is −1 (not cached).',
        'A miss leaves the list untouched; only hits change the order.',
      ],
      lines: [1, 2],
      scene: scene(['D', 'B', 'C'], { inMap: ['B', 'C', 'D'], hotSlot: 0 }),
      panel: [
        { label: 'get(A)', sub: 'not in map', value: -1, hot: true },
        { label: 'oldest', sub: 'list back', value: 'C' },
      ],
    },
    {
      title: 'Every operation is O(1)',
      tag: 'Result',
      body: [
        'The map finds any node instantly, and the doubly linked list moves or removes it instantly. Neither alone could do both.',
        '`get` and `put` are both **O(1)** time, and the cache uses **O(capacity)** space for the map plus the list.',
      ],
      lines: [1, 5],
      scene: scene(['D', 'B', 'C'], { inMap: ['B', 'C', 'D'] }),
      panel: [
        { label: 'get', sub: 'map + move to front', value: 'O(1)', hot: true },
        { label: 'put', sub: 'map + add / evict', value: 'O(1)', hot: true },
        { label: 'space', sub: 'map + list', value: 'O(cap)' },
      ],
    },
  ],
}
