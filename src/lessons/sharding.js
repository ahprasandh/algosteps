// Sharding: split one users table across 4 machines by user_id.
// Scenario: 100M users, 400 GB, 20,000 writes/s at peak; one machine handles ~5,000 writes/s.
const N = {
  app: { id: 'app', x: -300, y: 0, label: 'app', size: 46, h: 24 },
  rt: { id: 'rt', x: -130, y: 0, label: 'router', size: 56, h: 24 },
  db: { id: 'db', x: 110, y: 0, label: 'DB', size: 70, h: 40 },
  s0: { id: 's0', x: 110, y: -210, label: 's0', size: 50, h: 30 },
  s1: { id: 's1', x: 110, y: -70, label: 's1', size: 50, h: 30 },
  s2: { id: 's2', x: 110, y: 70, label: 's2', size: 50, h: 30 },
  s3: { id: 's3', x: 110, y: 210, label: 's3', size: 50, h: 30 },
  s4: { id: 's4', x: 290, y: 0, label: 's4', size: 50, h: 30 },
}
const SHARDS = ['s0', 's1', 's2', 's3']
const FOUR = ['app', 'rt', ...SHARDS]

// One graph layer: router fans out to every shown shard; `flow` lists targets with active traffic.
const scene = ({ show = FOUR, hot = [], dark = [], mint = [], blush = [], dim = [], tags = {}, flow = [], extra = [], packets = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({
    ...N[k],
    tone: hot.includes(k) ? 'accent' : dark.includes(k) ? 'dark' : mint.includes(k) ? 'mint' : blush.includes(k) ? 'blush' : dim.includes(k) ? 'dim' : 'stone',
    tag: tags[k],
    tagTone: hot.includes(k) ? 'accent' : 'dark',
  })),
  edges: [
    ['app', 'rt'],
    ...show.filter((k) => k !== 'app' && k !== 'rt').map((k) => ['rt', k]),
    ...extra,
  ].map(([a, b, bend]) => {
    const on = flow.includes(b) || flow.includes(`${a}>${b}`)
    return { from: a, to: b, tone: on ? 'accent' : undefined, flow: on ? true : undefined, bend }
  }),
  packets,
}]

export default {
  panelTitle: 'Users table',
  code: [
    'shardFor(userId):',
    '    // range: the shard whose id range holds userId',
    '    // hash:  spread ids evenly',
    '    return hash(userId) mod 4',
    'query(userId, sql):',
    '    s ← shardFor(userId)',
    '    return shards[s].run(sql)',
    'queryWithoutKey(sql):          // e.g. by email',
    '    ask all 4 shards, merge the answers',
  ],
  steps: [
    {
      title: 'Too big for one machine',
      tag: 'Concept',
      body: [
        'Our users table holds **100M users** in **400 GB** and takes **20,000 writes/s** at peak. One machine handles about 5,000 writes/s comfortably.',
        'Replicas do not help: each copy still applies every write. We have to split the data itself. That is **sharding**: each machine owns a slice of the rows.',
      ],
      picture: 'A library too big for one room puts A–F in one room, G–M in the next, and so on.',
      lines: [1],
      scene: scene({ show: ['app', 'rt', 'db'], hot: ['db'], tags: { db: '20,000 w/s' }, flow: ['db', 'rt'] }),
      panel: [
        { label: 'data', sub: '100M users', value: '400 GB' },
        { label: 'writes', sub: 'at peak', value: '20,000/s', hot: true },
        { label: 'one machine', sub: 'comfortable limit', value: '5,000/s' },
      ],
    },
    {
      title: 'Four shards',
      tag: 'Setup',
      body: [
        'We split the table into **4 shards**, `s0` to `s3`, each on its own machine (each with its own replicas, as in the last lesson).',
        'If the load spreads evenly, each shard stores 400 ÷ 4 = **100 GB** and takes 20,000 ÷ 4 = **5,000 writes/s**. The column that decides which shard owns a row is the **shard key**; here it is `user_id`.',
      ],
      lines: [1],
      scene: scene({ tags: { s0: '100 GB', s1: '100 GB', s2: '100 GB', s3: '100 GB' }, blush: SHARDS }),
      panel: [
        { label: 'shards', sub: 'machines', value: 4, hot: true },
        { label: 'per shard', sub: '400 GB ÷ 4', value: '100 GB' },
        { label: 'per shard', sub: '20,000 ÷ 4', value: '5,000 w/s' },
      ],
    },
    {
      title: 'Split by key range',
      tag: 'Range',
      body: [
        'The simplest split: each shard owns a **range** of ids. `s0` has 0–25M, `s1` 25–50M, `s2` 50–75M, `s3` 75–100M.',
        'User **31,000,000** falls in 25–50M, so the router sends the query to `s1`. Ranges keep neighbours together, so "users 1,000 to 2,000" is one shard\'s job.',
      ],
      lines: [2, 5, 6, 7],
      scene: scene({ hot: ['s1'], tags: { s0: '0–25M', s1: '25–50M', s2: '50–75M', s3: '75–100M' }, flow: ['rt', 's1'], packets: [{ id: 'q', from: 'rt', to: 's1', t: 0.55, label: 'id 31M' }] }),
      panel: [
        { label: 'user', sub: 'shard key', value: '31M' },
        { label: 'range', sub: '25M ≤ id < 50M', value: 's1', hot: true },
      ],
    },
    {
      title: 'Ranges make a hot shard',
      tag: 'Hot shard',
      body: [
        'New users get the next id, and new users are the busiest: they sign up, fill profiles, place first orders. All of that lands on `s3`.',
        '`s3` takes **11,000 writes/s** while the other three idle at 3,000 each. Splitting by range followed the ids, not the load.',
      ],
      lines: [2],
      scene: scene({ hot: ['s3'], dim: ['s0', 's1', 's2'], tags: { s0: '3,000', s1: '3,000', s2: '3,000', s3: '11,000 w/s' }, flow: ['s3'] }),
      panel: [
        { label: 's3', sub: 'newest ids', value: '11,000/s', hot: true },
        { label: 's0–s2', sub: 'each', value: '3,000/s' },
        { label: 'total', sub: '11,000 + 3 × 3,000', value: '20,000/s' },
      ],
    },
    {
      title: 'Split by hash',
      tag: 'Hash',
      body: [
        'Instead, scramble the key first: `hash(user_id) mod 4`. For user 42, hash(42) = 9,174 and 9,174 mod 4 = **2**, so the row lives on `s2`.',
        'Neighbouring ids now land on random shards, so new users spread out: about **5,000 writes/s** each. The cost: a range like "ids 1,000 to 2,000" now touches every shard.',
      ],
      lines: [3, 4, 5, 6, 7],
      scene: scene({ hot: ['s2'], mint: ['s0', 's1', 's3'], tags: { s0: '5,000', s1: '5,000', s2: '5,000 w/s', s3: '5,000' }, flow: ['rt', 's2'], packets: [{ id: 'q', from: 'rt', to: 's2', t: 0.55, label: '42 → 2' }] }),
      panel: [
        { label: 'hash(42)', sub: '', value: '9,174' },
        { label: 'mod 4', sub: 'shard number', value: 2, hot: true },
        { label: 'per shard', sub: 'even spread', value: '5,000/s' },
      ],
    },
    {
      title: 'Queries without the key',
      tag: 'Routing',
      body: [
        'The **router** holds the shard map. A query that includes `user_id` goes to exactly one shard.',
        '"Find the user with email mo@ex.com" has no `user_id`, so the router must ask all 4 shards and merge the answers: **scatter-gather**. It is as slow as the slowest shard. Pick the shard key your hottest queries already carry.',
      ],
      lines: [8, 9],
      scene: scene({ hot: ['rt'], blush: SHARDS, tags: { rt: 'by email?' }, flow: ['rt', ...SHARDS], packets: SHARDS.map((s) => ({ id: 'g' + s, from: 'rt', to: s, t: 0.5 })) }),
      panel: [
        { label: 'by user_id', sub: 'one shard', value: '1 call' },
        { label: 'by email', sub: 'every shard', value: '4 calls', hot: true },
      ],
    },
    {
      title: 'One hot key',
      tag: 'Hot key',
      body: [
        'A celebrity, user 7, gets **6,000 reads/s**. hash(7) mod 4 = 1, so all of it hits `s1` on top of its normal 5,000: **11,000/s**.',
        'Hashing cannot split a single key. Fixes: cache that user in front of the shard, or spread their data over several keys such as `7#0`, `7#1`.',
      ],
      lines: [4],
      scene: scene({ hot: ['s1'], tags: { s1: '11,000/s', s0: '5,000', s2: '5,000', s3: '5,000' }, flow: ['rt', 's1'], packets: [{ id: 'q', from: 'rt', to: 's1', t: 0.55, label: 'user 7' }] }),
      panel: [
        { label: 's1', sub: '5,000 + 6,000', value: '11,000/s', hot: true },
        { label: 'others', sub: 'each', value: '5,000/s' },
      ],
    },
    {
      title: 'Adding a fifth shard',
      tag: 'Resharding',
      body: [
        'Traffic grows and we add `s4`. The rule changes from `mod 4` to `mod 5`, and a row stays put only if both give the same answer. That happens for 4 of every 20 hash values: **20%**.',
        'So **80%** of the rows, 320 of 400 GB, must be copied to a new shard while the site stays live. This pain is why the next lesson exists.',
      ],
      lines: [4],
      scene: scene({
        show: [...FOUR, 's4'], hot: ['s4'], blush: SHARDS, tags: { s4: 'new · mod 5' },
        extra: SHARDS.map((k) => [k, 's4']), flow: SHARDS.map((k) => `${k}>s4`),
        packets: SHARDS.map((k) => ({ id: 'm' + k, from: k, to: 's4', t: 0.5 })),
      }),
      panel: [
        { label: 'stays', sub: 'h mod 4 = h mod 5', value: '20%' },
        { label: 'moves', sub: '0.8 × 400 GB', value: '320 GB', hot: true },
      ],
    },
    {
      title: 'What sharding costs',
      tag: 'Result',
      body: [
        'Sharding scales **writes and storage**: 5 shards hold 80 GB and take 4,000 writes/s each.',
        'In return, queries without the shard key fan out, transactions across shards get hard, one hot key can still overload one shard, and changing the shard count moves data. Choose the key carefully.',
      ],
      lines: [1, 5, 8],
      scene: scene({ show: [...FOUR, 's4'], mint: [...SHARDS, 's4'], tags: { s4: '80 GB each' }, flow: [...SHARDS, 's4'] }),
      panel: [
        { label: 'per shard', sub: '400 GB ÷ 5', value: '80 GB', hot: true },
        { label: 'per shard', sub: '20,000 ÷ 5', value: '4,000 w/s' },
        { label: 'no-key query', sub: 'fans out', value: '5 calls' },
      ],
    },
  ],
}
