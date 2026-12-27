// Indexes: full table scan vs a B-tree lookup, the write cost of indexes, and composite index order.
const EMAILS = ['raj', 'ana', 'zoe', 'eve', 'kim', 'bob', 'sue', 'ned'] // rows 1..8 in insert order

// The table: rows in insert order, labelled by row number.
const table = ({ hot = [], scan = false, extra = null } = {}) => {
  const cells = extra ? [...EMAILS, extra] : EMAILS
  return {
    type: 'array', id: 'rows', at: [-330, -200], title: 'users', start: 1,
    cells: cells.map((v, i) => ({ v, tone: hot.includes(i) ? 'accent' : i === 8 ? 'blush' : 'stone' })),
    range: scan ? { from: 0, to: cells.length - 1, label: 'all rows' } : undefined,
  }
}

// The index: a tiny B-tree. Root splits keys at k and r; leaf pages hold sorted emails.
const leaf = (v, hot, extra) => ({ v, id: v, tone: hot.includes(v) ? 'accent' : v === extra ? 'blush' : undefined, tag: hot.includes(v) && v !== 'a-j' && v !== 'k|r' ? '→ row 4' : undefined })
const index = ({ hot = [], extra = null } = {}) => {
  const page1 = ['ana', 'bob', 'eve']
  if (extra) page1.splice(1, 0, extra)
  return {
    type: 'tree', id: 'idx', at: [270, -230], nary: true, dx: 58, dy: 80,
    root: {
      v: 'k|r', id: 'root', tone: hot.includes('k|r') ? 'accent' : 'dark', children: [
        { v: 'a-j', id: 'p1', tone: hot.includes('a-j') ? 'accent' : 'blush', edgeTone: hot.includes('a-j') ? 'accent' : undefined, children: page1.map((v) => ({ ...leaf(v, hot, extra), edgeTone: hot.includes(v) ? 'accent' : undefined })) },
        { v: 'k-q', id: 'p2', tone: 'blush', children: ['kim', 'ned'].map((v) => leaf(v, hot, extra)) },
        { v: 'r-z', id: 'p3', tone: 'blush', children: ['raj', 'sue', 'zoe'].map((v) => leaf(v, hot, extra)) },
      ],
    },
  }
}
const idxTitle = { type: 'text', id: 'idxt', at: [270, -290], text: 'index on email', cls: 'ftitle' }

// Composite index on (country, age): entries sorted by country first, then age.
const COMBO = ['IN22', 'IN31', 'IN45', 'UK19', 'UK33', 'US28', 'US40']
const combo = (extra = {}) => ({ type: 'array', id: 'combo', at: [180, -200], title: '(country, age)', cells: COMBO, index: false, ...extra })

export default {
  panelTitle: 'Page reads',
  code: [
    'SELECT * FROM users WHERE email = \'eve@…\'',
    '// no index: full table scan',
    'for row in users:                // all 1,000,000',
    '    if row.email = target: emit row',
    '// index on email: walk the B-tree',
    'page ← root',
    'while page is not a leaf:',
    '    page ← child whose range holds target',
    'return the row the leaf points to',
    'CREATE INDEX ON users (country, age)',
  ],
  steps: [
    {
      title: 'Find one user among a million',
      tag: 'Concept',
      body: [
        'The `users` table has **1,000,000 rows**, stored in the order they were inserted. The login page runs `WHERE email = \'eve@…\'` thousands of times a minute.',
        'We draw just 8 rows. Eve happens to be row 4, but the database has no way of knowing that yet.',
      ],
      picture: 'Finding a topic in a thick book: read every page, or flip to the index at the back.',
      lines: [1],
      scene: [table()],
      panel: [
        { label: 'rows', sub: 'in users', value: '1,000,000', hot: true },
        { label: 'rows per page', sub: '8 KB disk pages', value: '~100' },
      ],
    },
    {
      title: 'No index: read everything',
      tag: 'Full scan',
      body: [
        'Without an index the only option is a **full table scan**: read every row and compare its email. Finding Eve at row 4 does not stop it, since another row might match too.',
        '1,000,000 rows at ~100 per page is 10,000 page reads. At about 0.1 ms each, that is roughly **1 second** for one login.',
      ],
      lines: [2, 3, 4],
      scene: [table({ hot: [3], scan: true })],
      panel: [
        { label: 'pages read', sub: '1,000,000 ÷ 100', value: '10,000', hot: true },
        { label: 'time', sub: '× 0.1 ms', value: '~1 s' },
      ],
    },
    {
      title: 'An index is a sorted copy',
      tag: 'B-tree',
      body: [
        'An **index** on `email` keeps every email in sorted order, each with a pointer back to its row. Databases store it as a **B-tree**: a root page that splits the key range, and leaf pages that hold the keys.',
        'Our root splits at `k` and `r`, so emails a–j, k–q and r–z each live in their own leaf page.',
      ],
      lines: [5],
      scene: [table(), index(), idxTitle],
      panel: [
        { label: 'index entries', sub: 'one per row', value: '1,000,000', hot: true },
        { label: 'order', sub: 'by email', value: 'sorted' },
      ],
    },
    {
      title: 'Walk down, not across',
      tag: 'Lookup',
      body: [
        'To find `eve`: the root says "e" comes before "k", so go to the a–j page. That leaf holds `eve` with a pointer to **row 4**. Read that row and you are done.',
        'At full size that is 3 index pages plus 1 table page: **4 page reads** instead of 10,000.',
      ],
      lines: [6, 7, 8, 9],
      scene: [table({ hot: [3] }), index({ hot: ['k|r', 'a-j', 'eve'] }), idxTitle],
      panel: [
        { label: 'pages read', sub: '3 index + 1 table', value: '4', hot: true },
        { label: 'time', sub: '× 0.1 ms', value: '~0.4 ms' },
      ],
    },
    {
      title: 'Why it stays shallow',
      tag: 'Numbers',
      body: [
        'A real index page holds about **100** keys, not 3. So one level covers 100 keys, two levels 10,000, and three levels 100 × 100 × 100 = 1,000,000.',
        'Growing to 100 million rows adds just one more level. Lookups cost O(log n) page reads. And because leaves are sorted, the same index also serves `ORDER BY email` and ranges like `email < \'c\'`.',
      ],
      lines: [6, 7, 8],
      scene: [table(), index({ hot: ['k|r'] }), idxTitle],
      panel: [
        { label: 'keys per page', sub: 'fan-out', value: '~100', hot: true },
        { label: '1M rows', sub: '100³', value: '3 levels' },
        { label: '100M rows', sub: '', value: '4 levels' },
      ],
    },
    {
      title: 'Every index slows writes',
      tag: 'Write cost',
      body: [
        'A new user `amy` signs up. The row is appended to the table, and the index must also put `amy` in its **sorted place** inside the a–j page.',
        'Say the table has 3 indexes. Then each insert writes 4 places: the table plus every index. Indexes also take disk space, so only index columns your queries actually filter or sort by.',
      ],
      lines: [5],
      scene: [table({ extra: 'amy' }), index({ extra: 'amy' }), idxTitle],
      panel: [
        { label: 'writes per insert', sub: 'table + 3 indexes', value: '4', hot: true },
        { label: 'without indexes', sub: '', value: '1' },
      ],
    },
    {
      title: 'Composite index: two columns',
      tag: 'Composite',
      body: [
        'Now the query is `WHERE country = \'IN\' AND age > 30`. An index on **(country, age)** sorts entries by country first, then by age within each country.',
        'All `IN` entries sit together, already sorted by age. The database jumps to `IN`, skips 22, and reads the contiguous run: IN31, IN45.',
      ],
      lines: [10],
      scene: [table({ extra: 'amy' }), combo({ hot: [1, 2], range: { from: 0, to: 2, label: 'IN' } })],
      panel: [
        { label: 'entries read', sub: 'one sorted run', value: '2', hot: true },
        { label: 'skipped', sub: 'other countries', value: '5' },
      ],
    },
    {
      title: 'Column order matters',
      tag: 'Composite',
      body: [
        'Now `WHERE age = 33` alone. Ages are only sorted **inside** each country, so 33 could be anywhere. The index cannot jump to it and must scan all 7 entries.',
        'Rule: a composite index helps queries that filter on its **leftmost** columns. Put the column you always filter by first, or add a separate index on `age`.',
      ],
      lines: [10],
      scene: [table({ extra: 'amy' }), combo({ hot: [4], range: { from: 0, to: 6, label: 'scan all' } })],
      panel: [
        { label: 'entries read', sub: 'age is not leftmost', value: '7', hot: true },
        { label: 'match', sub: 'UK, 33', value: '1' },
      ],
    },
    {
      title: 'What indexes cost and buy',
      tag: 'Result',
      body: [
        'An index turns an O(n) scan (10,000 pages, ~1 s) into an O(log n) walk (4 pages, ~0.4 ms).',
        'The price: extra disk space and one more write for every insert, update or delete. Index what you filter and sort by, with the most-used column first.',
      ],
      lines: [1, 6, 7, 8, 9],
      scene: [table({ hot: [3], extra: 'amy' }), index({ hot: ['k|r', 'a-j', 'eve'], extra: 'amy' }), idxTitle],
      panel: [
        { label: 'with index', sub: 'O(log n)', value: '4 pages', hot: true },
        { label: 'without', sub: 'O(n)', value: '10,000 pages' },
        { label: 'writes', sub: 'per insert, 3 indexes', value: '4' },
      ],
    },
  ],
}
