// Sets & maps on top of one hash table: dedupe a word list, then count the words.
// Toy hash: sum of letter positions (a=1 … z=26) mod 7.  cat 24 → 3, dog 26 → 5, owl 50 → 1, emu 39 → 4
const WORDS = ['cat', 'dog', 'cat', 'owl', 'dog', 'cat']
const SLOTS = ['0', '1', '2', '3', '4', '5', '6']
const words = (extra = {}) => ({ type: 'array', id: 'w', at: [-40, -190], title: 'words', cell: 38, cells: WORDS, ...extra })
const table = (chains, extra = {}) => ({ type: 'buckets', id: 't', buckets: chains, slotText: SLOTS, ...extra })
const label = (text) => ({ type: 'text', id: 'kind', at: [312, 182], text, anchor: 'start' })
const T = (s) => {
  // s: { slot: item } → 7 chains
  const out = [[], [], [], [], [], [], []]
  for (const [k, v] of Object.entries(s)) out[k] = [v]
  return out
}
const A = (v) => ({ v, tone: 'accent' })
const M = (v) => ({ v, tone: 'mint' })

export default {
  panelTitle: 'Set / map',
  code: [
    'seen ← empty set',
    'for w in words:',
    '    if w not in seen: add w to seen    // set',
    'count ← empty map',
    'for w in words:',
    '    if w in count: count[w] ← count[w] + 1',
    '    else: count[w] ← 1                  // map',
  ],
  steps: [
    {
      title: 'Membership vs lookup',
      tag: 'Concept',
      body: [
        'A **set** answers one question: is this item in here? A **map** goes one step further and stores a value for each key, like a word and how often it appears.',
        'Both are usually hash tables underneath. We will use the same 7-slot table and toy hash (sum of letter positions mod 7) on the six words below.',
      ],
      picture: 'A guest list only says who is invited; a coat-check board also says which hook each guest\'s coat is on.',
      lines: [1, 4],
      scene: [words(), table(T({})), label('set')],
      panel: [
        { label: 'words', sub: 'in the input', value: 6 },
        { label: 'set size', sub: 'distinct so far', value: 0 },
      ],
    },
    {
      title: 'Add "cat"',
      tag: 'Set',
      body: [
        '"cat" hashes to 24 mod 7 = **3**. Slot 3 is empty, so cat is new: store it there.',
      ],
      lines: [2, 3],
      scene: [words({ hot: [0] }), table(T({ 3: A('cat') }), { hot: [3] }), label('set')],
      panel: [
        { label: 'hash', sub: '"cat"', value: 3 },
        { label: 'set size', sub: 'distinct so far', value: 1, hot: true },
      ],
    },
    {
      title: 'A repeat is ignored',
      tag: 'Set',
      body: [
        '"dog" hashes to 26 mod 7 = 5 and is added. Then "cat" shows up again: slot 3 already holds cat, so there is nothing to do.',
        'A set **never stores duplicates**. Checking took one hash and one comparison, not a scan of everything seen so far.',
      ],
      lines: [3],
      scene: [words({ hot: [2], tones: { 0: 'dim', 1: 'dim' } }), table(T({ 3: M('cat'), 5: 'dog' }), { hot: [3] }), label('set')],
      panel: [
        { label: 'hash', sub: '"cat" again', value: 3 },
        { label: 'set size', sub: 'distinct so far', value: 2, hot: true },
      ],
    },
    {
      title: 'Deduplicated',
      tag: 'Set',
      body: [
        '"owl" is 50 mod 7 = **1**, so it is added. The last "dog" and "cat" are repeats and get skipped, like the earlier "cat" (pink).',
        'Six words in, **three** distinct words out: cat, dog, owl.',
      ],
      lines: [2, 3],
      scene: [words({ hot: [3], tones: { 0: 'dim', 1: 'dim', 2: 'blush', 4: 'blush', 5: 'blush' } }), table(T({ 1: A('owl'), 3: 'cat', 5: 'dog' }), { hot: [1] }), label('set')],
      panel: [
        { label: 'skipped', sub: 'repeats', value: 3 },
        { label: 'set size', sub: 'distinct', value: 3, hot: true },
      ],
    },
    {
      title: 'Is "emu" in the set?',
      tag: 'Set',
      body: [
        '"emu" is 5 + 13 + 21 = 39, and 39 mod 7 = **4**. Slot 4 is empty, so the answer is no.',
        'A membership test is O(1) on average. Doing the same on a plain list would mean checking every item.',
      ],
      lines: [3],
      scene: [words({ tones: { 0: 'dim', 1: 'dim', 2: 'dim', 3: 'dim', 4: 'dim', 5: 'dim' } }), table(T({ 1: 'owl', 3: 'cat', 5: 'dog' }), { hot: [4] }), label('set'), { type: 'tag', id: 'q', at: [173, 120], z: 16, text: 'emu → 4', tone: 'accent', dx: 50, dy: -50 }],
      panel: [
        { label: 'hash', sub: '"emu"', value: 4 },
        { label: 'contains', sub: 'slot 4 empty', value: 'no', hot: true },
      ],
    },
    {
      title: 'A map keeps a value',
      tag: 'Map',
      body: [
        'Now count instead. A **map** stores a key together with a value, so each entry is "word : count".',
        'The first "cat" and "dog" are new and start at 1. The second "cat" lands on slot 3 again, finds cat, and bumps its count to **2**.',
      ],
      lines: [5, 6, 7],
      scene: [words({ hot: [2], tones: { 0: 'dim', 1: 'dim' } }), table(T({ 3: A('cat:2'), 5: 'dog:1' }), { hot: [3] }), label('map')],
      panel: [
        { label: 'cat', sub: 'count', value: 2, hot: true },
        { label: 'dog', sub: 'count', value: 1 },
      ],
    },
    {
      title: 'Final counts',
      tag: 'Map',
      body: [
        'After all six words: cat appears **3** times, dog **2**, owl **1**. The counts add up to 6, one per word.',
        'The keys sit in exactly the same slots as in the set. The map just carries a number alongside each one.',
      ],
      lines: [5, 6, 7],
      scene: [words({ tones: { 0: 'dim', 1: 'dim', 2: 'dim', 3: 'dim', 4: 'dim', 5: 'dim' } }), table(T({ 1: 'owl:1', 3: M('cat:3'), 5: 'dog:2' })), label('map')],
      panel: [
        { label: 'cat', sub: 'count', value: 3, hot: true },
        { label: 'dog', sub: 'count', value: 2 },
        { label: 'owl', sub: 'count', value: 1 },
      ],
    },
    {
      title: 'Same engine, two jobs',
      tag: 'Result',
      body: [
        'A set is a map with no values. Each add, lookup or update costs **O(1)** on average, so deduplicating or counting n words takes **O(n)** time.',
        'Space is O(k) for k distinct keys. The price is that keys come out in hash order, not sorted or in the order they arrived.',
      ],
      lines: [3, 6],
      scene: [words(), table(T({ 1: 'owl:1', 3: 'cat:3', 5: 'dog:2' })), label('map')],
      panel: [
        { label: 'per op', sub: 'average', value: 'O(1)', hot: true },
        { label: 'all words', sub: 'n = 6', value: 'O(n)' },
      ],
    },
  ],
}
