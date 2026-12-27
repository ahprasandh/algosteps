// Files & media: one 12 MB photo, stored as a blob, uploaded with a signed URL, resized by workers, served by a CDN.
const N = {
  user: { id: 'user', x: -340, y: 40, label: 'Maya', size: 42 },
  api: { id: 'api', x: -160, y: -90, label: 'api', size: 46, h: 22 },
  db: { id: 'db', x: 40, y: -190, label: 'DB', size: 50, h: 30 },
  s3: { id: 's3', x: 40, y: 60, label: 'S3', size: 58, h: 30 },
  queue: { id: 'queue', x: 220, y: 0, label: 'queue', size: 50 },
  worker: { id: 'worker', x: 230, y: -160, label: 'worker', size: 54, h: 22 },
  cdn: { id: 'cdn', x: -150, y: 200, label: 'CDN', size: 48, h: 22 },
  fans: { id: 'fans', x: -340, y: 240, label: 'fans', size: 42 },
}
const EDGES = [
  ['user', 'api'], ['api', 'db'], ['user', 's3'], ['s3', 'queue'], ['queue', 'worker'],
  ['worker', 's3'], ['worker', 'db'], ['s3', 'cdn'], ['cdn', 'fans'],
]

// tones per node; tags text or [text, tone]; flow: [from, to] animated in that direction; dim: faded edges.
const scene = ({ tones = {}, tags = {}, flow = [], dim = [], packets = [], hide = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: Object.keys(N).filter((k) => !hide.includes(k)).map((k) => {
    const [tag, tagTone] = Array.isArray(tags[k]) ? tags[k] : [tags[k]]
    return { ...N[k], tone: tones[k] || 'stone', tag, tagTone }
  }),
  edges: EDGES.filter(([a, b]) => !hide.includes(a) && !hide.includes(b)).map(([a, b]) => {
    const same = (x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a)
    const f = flow.find(same)
    return { from: a, to: b, tone: f ? 'accent' : dim.some(same) ? 'dim' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}]

export default {
  panelTitle: 'One photo',
  code: [
    'upload(photo):',
    '    url ← api.presign("photos/91.jpg", 10 min)',
    '    PUT photo → url            // straight to storage',
    'on storage event "object created":',
    '    queue.push("photos/91.jpg")',
    'worker, for each job:',
    '    make 150, 600, 1080 px versions',
    '    DB: photo 91 status ← ready',
    'view: GET cdn/photos/91_600.jpg  // miss → S3',
  ],
  steps: [
    {
      title: 'A photo is not a row',
      tag: 'Concept',
      body: [
        'Maya posts a **12 MB** photo from her phone. The app gets about 50,000 uploads a day, and her friends will view each photo many times.',
        'Big files behave nothing like normal data: they are large, never edited, and read far more often than written. They deserve their own path.',
      ],
      picture: 'A cloakroom: the coat goes on a rack, you keep a small numbered ticket.',
      lines: [1],
      scene: scene({ tones: { user: 'accent' }, tags: { user: ['12 MB', 'accent'] }, hide: ['fans'] }),
      panel: [
        { label: 'photo', sub: 'from a phone', value: '12 MB', hot: true },
        { label: 'uploads', sub: 'per day', value: '50,000' },
      ],
    },
    {
      title: 'The naive way',
      tag: 'Problem',
      body: [
        'First attempt: send the file to the `api`, which stores it in a **blob column** in the database.',
        'On a 10 Mbit/s phone link, 12 MB takes about 10 s, holding an api connection the whole time. The DB grows by 50,000 × 12 MB = **600 GB a day**, making backups and replicas slow and costly.',
      ],
      lines: [1],
      scene: scene({
        tones: { api: 'accent', db: 'dark' }, tags: { api: ['busy 10 s', 'accent'], db: '+600 GB/day' },
        flow: [['user', 'api'], ['api', 'db']], hide: ['fans'],
        packets: [{ id: 'f', from: 'api', to: 'db', t: 0.5, label: '12 MB', tone: 'dark' }],
      }),
      panel: [
        { label: 'upload time', sub: '96 Mbit ÷ 10 Mbit/s', value: '~10 s' },
        { label: 'DB growth', sub: '50,000 × 12 MB', value: '600 GB/day', hot: true },
      ],
    },
    {
      title: 'Bytes vs facts',
      tag: 'Object storage',
      body: [
        'Split the photo in two. The bytes go to **object storage** (S3 or similar): a cheap, very durable key → file store that scales without limit.',
        'The database keeps only a small row: id 91, owner, key `photos/91.jpg`, size, status. About **200 bytes**, so 50,000 a day is just 10 MB.',
      ],
      lines: [2],
      scene: scene({
        tones: { s3: 'accent', db: 'blush' }, tags: { s3: ['bytes', 'accent'], db: 'row 200 B' },
        dim: [['user', 'api'], ['user', 's3']], hide: ['fans'],
      }),
      panel: [
        { label: 'DB row', sub: 'per photo', value: '200 B', hot: true },
        { label: 'DB growth', sub: '50,000 × 200 B', value: '10 MB/day' },
        { label: 'S3', sub: 'the 600 GB', value: 'blobs' },
      ],
    },
    {
      title: 'Ask for a signed URL',
      tag: 'Pre-signed',
      body: [
        'The phone asks the api: "I want to upload a 12 MB jpg." The api checks Maya is logged in, inserts row 91 as `pending`, and returns a **pre-signed URL**.',
        'That URL carries a signature that lets exactly one PUT to `photos/91.jpg` for the next **10 minutes**. No storage keys ever reach the phone.',
      ],
      lines: [2],
      scene: scene({
        tones: { api: 'accent', db: 'blush' }, tags: { api: ['sign', 'accent'], db: '91: pending' },
        flow: [['api', 'user'], ['api', 'db']], hide: ['fans'],
        packets: [{ id: 'f', from: 'api', to: 'user', t: 0.5, label: 'URL' }],
      }),
      panel: [
        { label: 'request', sub: 'tiny JSON', value: '< 1 KB' },
        { label: 'URL valid', sub: 'one key, PUT only', value: '10 min', hot: true },
        { label: 'row 91', sub: '', value: 'pending' },
      ],
    },
    {
      title: 'Upload straight to storage',
      tag: 'Direct upload',
      body: [
        'The phone PUTs the 12 MB **directly to S3** with that URL. S3 checks the signature and expiry, then stores the file.',
        'The api is not involved at all, so 10 slow seconds of upload cost it nothing. Storage is built to take thousands of these at once.',
      ],
      lines: [3],
      scene: scene({
        tones: { s3: 'accent', user: 'blush', api: 'dim' }, tags: { s3: ['photos/91.jpg', 'accent'] },
        flow: [['user', 's3']], hide: ['fans'],
        packets: [{ id: 'f', from: 'user', to: 's3', t: 0.55, label: '12 MB' }],
      }),
      panel: [
        { label: 'to S3', sub: 'straight from phone', value: '12 MB', hot: true },
        { label: 'through api', sub: '', value: '0 MB' },
      ],
    },
    {
      title: 'Thumbnails in the background',
      tag: 'Async',
      body: [
        'S3 fires an **"object created"** event onto a queue. A worker picks it up, makes 150, 600 and 1080 px versions, and writes them back to S3.',
        'It then marks row 91 `ready`. Maya never waits for resizing; if a worker dies, the job stays on the queue and another one retries it.',
      ],
      lines: [4, 5, 6, 7, 8],
      scene: scene({
        tones: { queue: 'blush', worker: 'accent', db: 'mint' }, tags: { worker: ['resize', 'accent'], db: '91: ready' },
        flow: [['s3', 'queue'], ['queue', 'worker'], ['worker', 's3'], ['worker', 'db']], hide: ['fans'],
        packets: [
          { id: 'f', from: 's3', to: 'queue', t: 0.5, label: 'event' },
          { id: 't', from: 'worker', to: 's3', t: 0.45, label: '3 sizes' },
        ],
      }),
      panel: [
        { label: '150 px', sub: 'thumbnail', value: '~10 KB' },
        { label: '600 px', sub: 'feed', value: '~80 KB', hot: true },
        { label: '1080 px', sub: 'full screen', value: '~250 KB' },
      ],
    },
    {
      title: 'Serve from the edge',
      tag: 'CDN',
      body: [
        'Friends scrolling the feed load `91_600.jpg` from a **CDN** edge near them, not from S3. The first request in a region is a miss and is fetched from S3; later ones are cache hits.',
        'With a 95% hit rate, 1,000,000 views a day send only 50,000 requests to S3.',
      ],
      lines: [9],
      scene: scene({
        tones: { cdn: 'accent', fans: 'mint' }, tags: { cdn: ['hit 95%', 'accent'], s3: 'miss 5%' },
        flow: [['cdn', 'fans'], ['s3', 'cdn']], dim: [['user', 'api'], ['user', 's3'], ['api', 'db']],
        packets: [{ id: 'f', from: 'cdn', to: 'fans', t: 0.5, label: '80 KB', tone: 'mint' }],
      }),
      panel: [
        { label: 'views', sub: 'per day', value: '1,000,000' },
        { label: 'CDN hits', sub: '95%', value: '950,000', hot: true },
        { label: 'S3 reads', sub: '5% misses', value: '50,000' },
      ],
    },
    {
      title: 'Each part does one job',
      tag: 'Result',
      body: [
        'The DB holds 200-byte facts, S3 holds the bytes, workers do slow work off the request path, and the CDN does the heavy reading.',
        'A feed image is 80 KB instead of 12 MB, **150× less** to download, and the api never touches a large file.',
      ],
      lines: [2, 3, 5, 9],
      scene: scene({
        tones: { db: 'blush', s3: 'blush', worker: 'blush', cdn: 'blush' },
        tags: { db: 'facts', s3: 'bytes', worker: 'slow work', cdn: 'reads' },
      }),
      panel: [
        { label: 'DB', sub: 'per photo', value: '200 B' },
        { label: 'feed image', sub: '12 MB ÷ 80 KB', value: '150× less', hot: true },
        { label: 'api load', sub: 'from file bytes', value: '0' },
      ],
    },
  ],
}
