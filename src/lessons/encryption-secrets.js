// Encryption & secrets: TLS in transit, encrypted disks at rest, envelope keys in a KMS, secrets kept out of code.
const N = {
  user: { id: 'user', x: -350, y: 40, label: 'user', size: 42 },
  lb: { id: 'lb', x: -190, y: 40, label: 'LB', size: 44 },
  app: { id: 'app', x: -20, y: 40, label: 'app', size: 50, h: 24 },
  db: { id: 'db', x: 160, y: 130, label: 'DB', size: 54, h: 30 },
  kms: { id: 'kms', x: 160, y: -60, label: 'KMS', size: 48 },
  vault: { id: 'vault', x: -20, y: -150, label: 'vault', size: 50 },
  git: { id: 'git', x: -200, y: -150, label: 'git', size: 44 },
}
const EDGES = [['user', 'lb'], ['lb', 'app'], ['app', 'db'], ['app', 'kms'], ['app', 'vault'], ['git', 'app']]

// Small rows of key blocks drawn under the diagram.
const keyRow = (id, at, cells, labels, title) => ({ type: 'array', id, at, cells, labels, title, cell: 40, gap: 16 })
const symAsym = () => [
  keyRow('sym', [-330, 190], [{ v: 'key', tone: 'blush' }, { v: 'key', tone: 'blush' }], ['lock', 'unlock'], 'symmetric'),
  keyRow('asym', [-330, 290], [{ v: 'pub', tone: 'mint' }, { v: 'priv', tone: 'dark' }], ['lock', 'unlock'], 'asymmetric'),
]
const envelope = (tones = {}) => [
  keyRow('env', [-330, 220], [{ v: 'data', tone: tones.data || 'stone' }, { v: 'DEK', tone: tones.dek || 'stone' }, { v: 'KEK', tone: tones.kek || 'stone' }], ['500 GB', 'wrapped', 'in KMS'], 'envelope'),
]

// `tone` map per node, `tags`, `flow` edges [from, to, tone?], travelling `packets`, extra layers.
const scene = ({ tone = {}, tags = {}, tagTone = {}, flow = [], edge = {}, packets = [], extra = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: Object.keys(N).map((k) => ({ ...N[k], tone: tone[k] || 'stone', tag: tags[k], tagTone: tagTone[k] })),
  edges: EDGES.map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    return { from: a, to: b, tone: f ? f[2] || 'accent' : edge[`${a}-${b}`], flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}, ...extra]

export default {
  panelTitle: 'Keys and secrets',
  code: [
    '// in transit',
    'connect with TLS: agree a session key, then encrypt with AES',
    '// at rest (envelope encryption)',
    'DEK ← random 256-bit key;  disk ← AES(data, DEK)',
    'wrappedDEK ← KMS.encrypt(DEK)        // the KEK never leaves the KMS',
    'keep wrappedDEK next to the data; forget the plain DEK',
    'on start: DEK ← KMS.decrypt(wrappedDEK)',
    '// secrets',
    'dbPassword ← vault.get("db/password")  // never in code or git',
    'every 30 days: rotate(dbPassword)',
  ],
  steps: [
    {
      title: 'Three things to protect',
      tag: 'Concept',
      body: [
        'A shop stores 500 GB of orders. The data must be safe while it **moves** (browser → servers → database), while it **rests** on disks and backups, and the **keys and passwords** that unlock it must be safe too.',
        'Encryption turns data into noise that only a key holder can read. So the whole game comes down to who holds which key.',
      ],
      picture: 'An armoured van for moving cash, a safe for storing it, and a strict rule about who carries the safe key.',
      lines: [1, 3, 8],
      scene: scene({ tone: { user: 'accent', db: 'blush', kms: 'blush' }, tags: { user: 'moving', db: 'resting', kms: 'keys' }, tagTone: { user: 'accent' } }),
      panel: [
        { label: 'data', sub: 'orders in the DB', value: '500 GB', hot: true },
        { label: 'states', sub: 'in transit, at rest, keys', value: 3 },
      ],
    },
    {
      title: 'Two kinds of keys',
      tag: 'Compare',
      body: [
        '**Symmetric** encryption (e.g. AES-256) uses one 32-byte key to lock and unlock. It is very fast, gigabytes per second, but both sides need the same secret key.',
        '**Asymmetric** encryption uses a key pair: anyone can lock with the public key, only the private key unlocks. It solves "how do we share a key" but is far slower, so it is used only to set things up.',
      ],
      lines: [2],
      scene: scene({ tone: { user: 'blush', lb: 'blush' }, extra: symAsym() }),
      panel: [
        { label: 'AES-256 key', sub: 'symmetric', value: '32 B', hot: true },
        { label: 'speed', sub: 'symmetric', value: 'GB/s' },
        { label: 'asymmetric', sub: 'used for', value: 'setup' },
      ],
    },
    {
      title: 'In transit: TLS',
      tag: 'TLS',
      body: [
        'The browser and the load balancer run a **TLS** handshake. The server proves its identity with a certificate, and the two sides use asymmetric maths to agree a fresh symmetric session key, in 1 round trip (~30 ms).',
        'After that every byte is AES-encrypted. Inside the data centre, LB → app → DB use TLS too: never assume the internal network is private.',
      ],
      lines: [1, 2],
      scene: scene({ tone: { user: 'blush', lb: 'accent', app: 'blush' }, tags: { lb: 'cert', app: 'TLS' }, tagTone: { lb: 'accent' }, flow: [['user', 'lb'], ['lb', 'app'], ['app', 'db']], packets: [{ id: 'p', from: 'user', to: 'lb', t: 0.5, label: 'AES' }] }),
      panel: [
        { label: 'handshake', sub: 'TLS 1.3', value: '1 RTT', hot: true },
        { label: 'cost', sub: 'once per connection', value: '~30 ms' },
        { label: 'hops encrypted', sub: 'user→LB→app→DB', value: 3 },
      ],
    },
    {
      title: 'At rest: encrypt the disk',
      tag: 'At rest',
      body: [
        'The database encrypts its 500 GB with a random 256-bit **data key** (DEK). A stolen disk, snapshot or backup file is useless noise without it.',
        'This guards against lost hardware and leaked backups. It does not stop someone who can already ask the running app for data; that is what authentication and authorization are for.',
      ],
      lines: [4],
      scene: scene({ tone: { db: 'accent' }, tags: { db: 'AES(data, DEK)' }, tagTone: { db: 'accent' }, flow: [['app', 'db']], extra: envelope({ data: 'accent', dek: 'blush' }) }),
      panel: [
        { label: 'data key', sub: 'random', value: '256 bit', hot: true },
        { label: 'encrypted', sub: 'disk + backups', value: '500 GB' },
      ],
    },
    {
      title: 'Lock the key: KMS',
      tag: 'KMS',
      body: [
        'Where does the DEK live? Not next to the data in plain form. A **key management service** holds a master key (KEK) that never leaves it. The DEK is stored only "wrapped": encrypted by the KEK.',
        'At startup the app sends the wrapped DEK to the KMS and gets the plain DEK back, in memory only. One call of ~10 ms, and the KMS logs every use.',
      ],
      lines: [5, 6, 7],
      scene: scene({ tone: { kms: 'accent', app: 'blush' }, tags: { kms: 'KEK stays here' }, tagTone: { kms: 'accent' }, flow: [['app', 'kms']], packets: [{ id: 'p', from: 'app', to: 'kms', t: 0.55, label: 'wrapped DEK' }], extra: envelope({ dek: 'blush', kek: 'accent' }) }),
      panel: [
        { label: 'KMS call', sub: 'once at startup', value: '~10 ms', hot: true },
        { label: 'KEK', sub: 'leaves the KMS', value: 'never' },
        { label: 'every use', sub: 'audit log', value: 'logged' },
      ],
    },
    {
      title: 'Keep secrets out of code',
      tag: 'Secrets',
      body: [
        'The app also needs the database password. Writing it in the code or a config file in **git** means everyone with repo access has it, and git history keeps it even after you delete the line.',
        'Instead it lives in a **secrets manager** (vault). The app proves its own identity and fetches the password at startup. If a secret ever lands in git, treat it as leaked and rotate it.',
      ],
      lines: [9],
      scene: scene({ tone: { vault: 'accent', git: 'dim', app: 'blush' }, tags: { vault: 'db/password', git: 'no secrets' }, tagTone: { vault: 'accent', git: 'quiet' }, flow: [['vault', 'app']], edge: { 'git-app': 'dim' }, packets: [{ id: 'p', from: 'vault', to: 'app', t: 0.5, label: 'secret' }] }),
      panel: [
        { label: 'secrets in git', sub: 'allowed', value: 0, hot: true },
        { label: 'fetched', sub: 'by the app', value: 'at start' },
      ],
    },
    {
      title: 'Rotate on a schedule',
      tag: 'Rotation',
      body: [
        'Keys and passwords should change regularly, so a leak has a short life. The DB password **rotates every 30 days**: v2 is created, apps pick it up within 5 minutes, and v1 is revoked an hour later.',
        'Rotating the KEK is cheap thanks to envelope encryption: re-wrap each 32-byte DEK with the new KEK. The 500 GB of data is not re-encrypted.',
      ],
      lines: [10, 5],
      scene: scene({ tone: { vault: 'accent', kms: 'accent', app: 'blush' }, tags: { vault: 'v1 → v2', kms: 'new KEK' }, tagTone: { vault: 'accent', kms: 'accent' }, flow: [['vault', 'app'], ['app', 'kms']], extra: envelope({ dek: 'accent', kek: 'mint' }) }),
      panel: [
        { label: 'DB password', sub: 'rotation period', value: '30 days', hot: true },
        { label: 'overlap', sub: 'v1 and v2 both valid', value: '1 h' },
        { label: 'KEK rotation', sub: 're-wrap DEKs only', value: '32 B each' },
      ],
    },
    {
      title: 'The full picture',
      tag: 'Result',
      body: [
        '**TLS** on every hop, **disks encrypted** with data keys, data keys **wrapped by a KMS**, passwords in a **vault**, and everything rotated on a schedule.',
        'The cost is small: one ~30 ms handshake per connection, one ~10 ms KMS call at startup, and AES running at gigabytes per second.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      scene: scene({ tone: { lb: 'mint', db: 'mint', kms: 'dark', vault: 'dark', git: 'dim' }, tags: { lb: 'TLS', db: 'encrypted', kms: 'KEK', vault: 'secrets' }, extra: envelope({ data: 'mint', dek: 'blush', kek: 'dark' }) }),
      panel: [
        { label: 'handshake', sub: 'per connection', value: '~30 ms', hot: true },
        { label: 'KMS', sub: 'per startup', value: '~10 ms' },
        { label: 'AES', sub: 'bulk data', value: 'GB/s' },
      ],
    },
  ],
}
