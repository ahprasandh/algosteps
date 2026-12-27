// Storage engines: a B-tree overwrites pages in place; an LSM tree appends, flushes sorted files, compacts.
const G = { v: '', tone: 'ghost' }

// ── B-tree side: a root page and three leaf pages, plus the contents of leaf page a-f.
const btree = ({ hot = [], page = ['a=1', 'c=9', 'f=2'], pageHot = [] } = {}) => [
  {
    type: 'tree', id: 'bt', at: [-330, -240], nary: true, dx: 70, dy: 80,
    root: {
      v: 'root', id: 'root', tone: hot.includes('root') ? 'accent' : 'dark', children: ['a-f', 'g-o', 'p-z'].map((v) => ({
        v, id: v, tone: hot.includes(v) ? 'accent' : 'blush', edgeTone: hot.includes(v) ? 'accent' : undefined,
      })),
    },
  },
  { type: 'text', id: 'btt', at: [-330, -295], text: 'B-tree pages', cls: 'ftitle' },
  { type: 'array', id: 'page', at: [-470, -60], title: 'page a-f', cells: page, hot: pageHot, index: false },
]

// ── LSM side: memtable and WAL (top), SSTables on disk (below).
const ROWS = { mem: -270, wal: -170, s1: -50, s2: 55, s3: -50 }
const arr = (id, title, cells, extra = {}) => ({ type: 'array', id, at: [60, ROWS[id]], title, cells, index: false, ...extra })
const pad = (cells, n = 4) => [...cells, ...Array(Math.max(0, n - cells.length)).fill(G)]
const lsm = ({ mem = [], wal = [], s1 = null, s2 = null, s3 = null, memHot = [], walHot = [], s1x = {}, s2x = {}, s3x = {} } = {}) => [
  arr('mem', 'memtable (RAM)', pad(mem), { hot: memHot }),
  arr('wal', 'WAL (disk)', pad(wal), { hot: walHot }),
  ...(s1 ? [arr('s1', 'SSTable 1', s1, s1x)] : []),
  ...(s2 ? [arr('s2', 'SSTable 2', s2, s2x)] : []),
  ...(s3 ? [arr('s3', 'SSTable 3', s3, s3x)] : []),
]

const SST1 = ['a=1', 'b=5', 'c=9', 'f=2']
const SST2 = ['b=✕', 'c=7', 'd=4', 'e=6']
const SST3 = ['a=1', 'c=7', 'd=4', 'e=6', 'f=2']

export default {
  panelTitle: 'Disk work',
  code: [
    '// B-tree: update in place',
    'put(k, v):  page ← walk root → leaf holding k',
    '            log to WAL, then overwrite page',
    '// LSM tree: append now, sort and tidy later',
    'put(k, v):  append (k, v) to WAL',
    '            memtable[k] ← v          // sorted, in RAM',
    '            if memtable full: flush as SSTable',
    'get(k):     memtable, then SSTables newest → oldest',
    'compact():  merge SSTables, keep newest per key',
  ],
  steps: [
    {
      title: 'Two ways to keep data on disk',
      tag: 'Concept',
      body: [
        'Every database has a **storage engine**: the part that decides how keys and values are laid out on disk. We will store a few stock counts like `c=3` and then change them.',
        'There are two big families. **B-trees** edit data where it lives. **LSM trees** only ever append, and sort things out later.',
      ],
      picture: 'A filing cabinet where you find the folder and swap the sheet, versus a notebook where you just write the next line.',
      lines: [1, 4],
      scene: [...btree({ page: ['a=1', 'c=3', 'f=2'] }), ...lsm()],
      panel: [
        { label: 'B-tree', sub: 'PostgreSQL, MySQL InnoDB', value: 'in place', hot: true },
        { label: 'LSM tree', sub: 'RocksDB, Cassandra', value: 'append' },
      ],
    },
    {
      title: 'B-tree: overwrite the page',
      tag: 'B-tree',
      body: [
        'To set `c=9`, the B-tree walks from the root to the leaf **page** that covers a–f, then rewrites that page with the new value. The change is first logged to a write-ahead log (WAL) so a crash cannot lose it.',
        'Changing a few bytes still rewrites a whole **4 KB page**, at whatever spot on disk that page lives. Many writes means many **random** disk writes.',
      ],
      lines: [2, 3],
      scene: [...btree({ hot: ['root', 'a-f'], page: ['a=1', 'c=9', 'f=2'], pageHot: [1] }), ...lsm()],
      panel: [
        { label: 'per update', sub: 'rewrite one page', value: '4 KB', hot: true },
        { label: 'disk pattern', sub: 'pages all over disk', value: 'random' },
      ],
    },
    {
      title: 'B-tree reads: one known place',
      tag: 'B-tree',
      body: [
        'Reading `c` follows the same path: root, then page a–f. Each key has exactly **one** home, so a read touches about 3–4 pages even for millions of keys.',
        'That makes B-tree reads fast and predictable, which is why most SQL databases use them.',
      ],
      lines: [2],
      scene: [...btree({ hot: ['root', 'a-f'], page: ['a=1', 'c=9', 'f=2'], pageHot: [1] }), ...lsm()],
      panel: [
        { label: 'get(c)', sub: 'root + leaf page', value: '2 pages', hot: true },
        { label: 'copies of c', sub: 'on disk', value: '1' },
      ],
    },
    {
      title: 'LSM: append and sort in RAM',
      tag: 'LSM write',
      body: [
        'An LSM tree handles the same writes differently. Four writes arrive: `c=9`, `a=1`, `f=2`, `b=5`. Each is **appended** to the WAL (cheap sequential writes) and put into the **memtable**, a sorted structure in memory.',
        'Nothing on disk is ever overwritten. The WAL keeps arrival order; the memtable keeps key order.',
      ],
      lines: [5, 6],
      scene: [...btree(), ...lsm({ mem: SST1, wal: ['c=9', 'a=1', 'f=2', 'b=5'], memHot: [0, 1, 2, 3], walHot: [3] })],
      panel: [
        { label: 'writes', sub: 'appended to WAL', value: '4', hot: true },
        { label: 'disk pattern', sub: 'end of the log', value: 'sequential' },
      ],
    },
    {
      title: 'Flush: memtable becomes a file',
      tag: 'Flush',
      body: [
        'Our memtable holds 4 entries (64 MB is typical in real systems). It is full, so it is written to disk in one go as a sorted, **immutable** file: an **SSTable** (sorted string table).',
        'One big sequential write replaces many small random ones. The WAL entries are now safe in the SSTable, so the log is cleared.',
      ],
      lines: [7],
      scene: [...btree(), ...lsm({ s1: SST1, s1x: { hot: [0, 1, 2, 3] } })],
      panel: [
        { label: 'flushed', sub: 'one sequential write', value: '4 entries', hot: true },
        { label: 'SSTables', sub: 'on disk', value: '1' },
      ],
    },
    {
      title: 'Updates and deletes pile up',
      tag: 'LSM write',
      body: [
        'Next: `c=7` (an update), delete `b`, `d=4`, `e=6`. The delete is stored as a **tombstone** `b=✕`, a marker that says "b is gone". The memtable fills and flushes as SSTable 2.',
        'SSTable 1 still says `c=9` and `b=5`. Old values are not removed; the newer file simply wins.',
      ],
      lines: [5, 6, 7],
      scene: [...btree(), ...lsm({ s1: SST1, s2: SST2, s1x: { tones: { 1: 'dim', 2: 'dim' } }, s2x: { hot: [0, 1, 2, 3] } })],
      panel: [
        { label: 'SSTables', sub: 'on disk', value: '2', hot: true },
        { label: 'stale entries', sub: 'b=5, c=9', value: '2' },
      ],
    },
    {
      title: 'Reads check newest first',
      tag: 'LSM read',
      body: [
        '`get(c)`: not in the memtable, found in SSTable 2 as `c=7`. Stop there; it is the newest. `get(a)` has to look in the memtable, then SSTable 2, then SSTable 1: **3 places** for one key.',
        'Each SSTable keeps a small **Bloom filter** that can say "a is definitely not here", which skips most useless file reads. Still, reads do more work than in a B-tree.',
      ],
      lines: [8],
      scene: [...btree(), ...lsm({ s1: SST1, s2: SST2, s1x: { hot: [0], tones: { 1: 'dim', 2: 'dim' }, pointers: [{ i: 0, label: 'get a' }] }, s2x: { hot: [1], pointers: [{ i: 1, label: 'get c' }] } })],
      panel: [
        { label: 'get(c)', sub: 'memtable, SST 2', value: '2 checks', hot: true },
        { label: 'get(a)', sub: 'memtable, SST 2, SST 1', value: '3 checks' },
      ],
    },
    {
      title: 'Compaction tidies up',
      tag: 'Compaction',
      body: [
        'In the background, **compaction** merges SSTables 1 and 2 like merge sort merges two sorted lists. For each key it keeps only the newest value, and drops `b` entirely because of its tombstone.',
        '8 entries become 5 in SSTable 3, and reads now check one file. The price is extra disk work: data gets rewritten several times over its life.',
      ],
      lines: [9],
      scene: [...btree(), ...lsm({ s3: SST3, s3x: { hot: [0, 1, 2, 3, 4] } })],
      panel: [
        { label: 'entries', sub: '4 + 4 merged', value: '8 → 5', hot: true },
        { label: 'dropped', sub: 'b=5, b=✕, c=9', value: '3' },
      ],
    },
    {
      title: 'Read-friendly vs write-friendly',
      tag: 'Result',
      body: [
        '**B-tree**: each key lives in one page, so reads take O(log n) page hops and are predictable; every write is a random page rewrite.',
        '**LSM tree**: writes are sequential appends, so it absorbs heavy write loads (logs, metrics, messages); reads may check several files and compaction costs background I/O. Pick by your read/write mix.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      scene: [...btree({ hot: ['root', 'a-f'] }), ...lsm({ s3: SST3, s3x: { tones: { 1: 'mint' } } })],
      panel: [
        { label: 'B-tree', sub: 'reads first', value: 'random writes', hot: true },
        { label: 'LSM tree', sub: 'writes first', value: 'sequential' },
        { label: 'LSM extra', sub: 'background', value: 'compaction' },
      ],
    },
  ],
}
