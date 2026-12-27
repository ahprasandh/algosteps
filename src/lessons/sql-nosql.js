// SQL vs NoSQL: the same shop data as joined tables, a document, key-value pairs and a wide-column log.
const USERS = [[1, 'Ana'], [2, 'Ben']]
const ORDERS = [[101, 1, 30], [102, 1, 12], [103, 2, 8]]

// Relational side: two tables drawn with one record per column and the field names on the left
// (so the labels stay readable in the isometric view). `uHot` / `oHot` are record numbers to highlight.
const T = (records) => records[0].map((_, f) => records.map((r) => r[f]))
const sql = ({ uHot = [], oHot = [], fieldHot = null, dim = false, extra = null, marks = [] } = {}) => {
  const paint = (records, hot, isOrders) => T(records).map((row, f) => row.map((v, i) => ({
    v, tone: hot.includes(i) ? 'accent' : isOrders && f === fieldHot ? 'blush' : dim ? 'dim' : 'stone',
  })))
  const orders = paint(ORDERS, oHot, true)
  if (extra) extra.forEach((v, f) => orders[f].push({ v, tone: 'dark' }))
  return [
    { type: 'grid', id: 'users', at: [-330, -170], title: 'users', rowLabels: ['id', 'name'], rows: paint(USERS, uHot, false), cell: 38 },
    { type: 'grid', id: 'orders', at: [-330, -10], title: 'orders', rowLabels: ['id', 'user', 'total'], rows: orders, cell: 38, marks },
  ]
}
const DOC = { type: 'array', id: 'doc', at: [40, -190], title: 'doc u1', cells: ['u1', 'Ana', 'o101', 'o102'], labels: ['_id', 'name', '$30', '$12'] }
const KV = { type: 'array', id: 'kv', at: [40, -190], title: 'key → value', cells: ['{…}', '{…}', '{…}'], labels: ['s:ab', 's:cd', 's:ef'] }
const WIDE = {
  type: 'grid', id: 'wide', at: [60, -190], title: 'events', rowLabels: ['user', 'time', 'act'], cell: 38,
  rows: [['u1', 'u1', 'u1', 'u2'], ['9:01', '9:03', '9:04', '9:02'], ['view', 'cart', 'buy', 'view']],
}

export default {
  panelTitle: 'Model',
  code: [
    '// SQL: separate tables, joined when you read',
    'SELECT o.id, o.total FROM orders o',
    '    JOIN users u ON o.user = u.id',
    '    WHERE u.name = \'Ana\'',
    '// Document: one record holds the whole thing',
    'users.find({ _id: \'u1\' })',
    '// Key-value: lookup by exact key only',
    'get(\'s:ab\')',
    '// Wide-column: one partition, rows sorted',
    'SELECT * FROM events WHERE user = \'u1\'',
  ],
  steps: [
    {
      title: 'Same data, two families',
      tag: 'Concept',
      body: [
        'A small shop has two customers, Ana and Ben, and three orders. Ana placed orders 101 ($30) and 102 ($12); Ben placed 103 ($8).',
        '**SQL** databases split this into tables and connect them when you ask. **NoSQL** databases store it in the shape your app reads it: a document, a value under a key, or sorted rows in a partition.',
      ],
      picture: 'A filing cabinet of standard forms cross-referenced by number, versus one folder per customer with everything inside.',
      lines: [1, 5],
      scene: [...sql(), DOC],
      panel: [
        { label: 'users', sub: 'Ana, Ben', value: '2', hot: true },
        { label: 'orders', sub: '101, 102, 103', value: '3' },
      ],
    },
    {
      title: 'Tables with a fixed schema',
      tag: 'SQL',
      body: [
        'In a relational database every row of `orders` has the same columns: `id`, `user`, `total`. That shape is the **schema**, and the database enforces it.',
        'The `user` column holds an id from the `users` table. Each fact is stored once: Ana\'s name lives in one row, no matter how many orders she places.',
      ],
      lines: [1],
      scene: sql({ fieldHot: 1 }),
      panel: [
        { label: 'schema', sub: 'columns per row', value: 'fixed', hot: true },
        { label: 'Ana\'s name', sub: 'stored', value: 'once' },
      ],
    },
    {
      title: 'Join at read time',
      tag: 'SQL',
      body: [
        'To list Ana\'s orders, the query finds Ana (`id` 1) in `users`, then **joins** every order whose `user` is 1: orders 101 and 102, $42 in total.',
        'You can ask questions nobody planned for, like "revenue per customer", with the same tables. That flexibility is the big strength of SQL.',
      ],
      lines: [2, 3, 4],
      scene: sql({ uHot: [0], oHot: [0, 1] }),
      panel: [
        { label: 'matched', sub: 'orders with user = 1', value: '2', hot: true },
        { label: 'Ana\'s total', sub: '$30 + $12', value: '$42' },
      ],
    },
    {
      title: 'The database guards the rules',
      tag: 'SQL',
      body: [
        'Someone tries to insert order 104 for user 9. There is no user 9, so the **foreign key** check rejects it.',
        'SQL databases also run **transactions**: "create the order and take the money" either both happen or neither does. Correctness is handled for you.',
      ],
      lines: [1],
      scene: sql({ dim: true, extra: [104, 9, 5], marks: [{ r: 1, c: 3, label: 'no user 9', tone: 'accent' }] }),
      panel: [
        { label: 'order 104', sub: 'user 9 does not exist', value: 'rejected', hot: true },
        { label: 'transactions', sub: 'all or nothing', value: 'ACID' },
      ],
    },
    {
      title: 'Document: one record, no join',
      tag: 'Document',
      body: [
        'A **document** database (MongoDB style) keeps Ana and her orders together in one JSON-like record. The app reads her page with one lookup by `_id`, no join needed.',
        'Documents do not need the same fields: Ben\'s could add a `phone` without changing Ana\'s. The cost: data shared between documents gets copied, and copies can drift apart.',
      ],
      lines: [5, 6],
      scene: [...sql({ dim: true }), { ...DOC, hot: [0, 1, 2, 3] }],
      panel: [
        { label: 'reads', sub: 'Ana + her orders', value: '1 lookup', hot: true },
        { label: 'schema', sub: 'per document', value: 'flexible' },
      ],
    },
    {
      title: 'Key-value: only by key',
      tag: 'Key-value',
      body: [
        'A **key-value** store (Redis, DynamoDB style) keeps an opaque value under each key. `get(\'s:ab\')` returns session `ab` in about a millisecond.',
        'That is all it does. Asking "which sessions belong to Ana?" means reading every value, so the keys must match how the app looks things up.',
      ],
      lines: [7, 8],
      scene: [...sql({ dim: true }), { ...KV, hot: [0], pointers: [{ i: 0, label: 'get s:ab' }] }],
      panel: [
        { label: 'get by key', sub: 'in memory', value: '~1 ms', hot: true },
        { label: 'query by value', sub: 'not supported', value: 'scan' },
      ],
    },
    {
      title: 'Wide-column: huge sorted logs',
      tag: 'Wide-column',
      body: [
        'A **wide-column** store (Cassandra style) groups rows by a partition key, here `user`, and keeps each partition sorted by `time`.',
        'Reading "Ana\'s activity today" is one partition read: her 3 events in order. Partitions spread over many machines, so it takes millions of writes per second well, but there are no joins.',
      ],
      lines: [9, 10],
      scene: [...sql({ dim: true }), { ...WIDE, hot: [0, 1, 2].flatMap((c) => [[0, c], [1, c], [2, c]]) }],
      panel: [
        { label: 'partition u1', sub: 'rows sorted by time', value: '3 rows', hot: true },
        { label: 'joins', sub: 'do it in the app', value: 'none' },
      ],
    },
    {
      title: 'Which one to pick',
      tag: 'Result',
      body: [
        'Start with **SQL** when data is related and must stay correct: orders, payments, stock. Joins, schema and transactions save you work.',
        'Reach for **NoSQL** when one access pattern dominates and scale or shape matters more: documents for self-contained records, key-value for sessions and caches, wide-column for huge write-heavy logs. Many systems use both.',
      ],
      lines: [1, 5, 7, 9],
      scene: [...sql({ oHot: [0, 1, 2] }), { ...DOC, hot: [0] }],
      panel: [
        { label: 'SQL', sub: 'related data, transactions', value: 'orders', hot: true },
        { label: 'document', sub: 'one record per read', value: 'profiles' },
        { label: 'key-value', sub: 'exact key, fast', value: 'sessions' },
        { label: 'wide-column', sub: 'write-heavy logs', value: 'events' },
      ],
    },
  ],
}
