// Message queues: a photo site hands thumbnail jobs to workers through a queue.
const N = {
  web: { id: 'web', x: -300, y: 40, label: 'web', size: 46 },
  queue: { id: 'queue', x: -80, y: 40, label: 'queue', size: 54, h: 26 },
  w1: { id: 'w1', x: 130, y: -70, label: 'w1', size: 42 },
  w2: { id: 'w2', x: 150, y: 40, label: 'w2', size: 42 },
  w3: { id: 'w3', x: 130, y: 150, label: 'w3', size: 42 },
  s3: { id: 's3', x: 340, y: 40, label: 'S3', size: 48, h: 28 },
  dlq: { id: 'dlq', x: -250, y: 230, label: 'DLQ', size: 44, h: 22 },
}
const EDGES = [['web', 'queue'], ['queue', 'w1'], ['queue', 'w2'], ['queue', 'w3'], ['w1', 's3'], ['w2', 's3'], ['w3', 's3'], ['queue', 'dlq']]
const MAIN = ['web', 'queue', 'w1', 'w2', 'w3', 's3']

// Jobs waiting in the queue, oldest first (left).
const backlog = (cells, extra = {}) => ({ type: 'array', id: 'backlog', at: [-340, -170], cells, title: 'waiting', index: false, cell: 36, ...extra })

const scene = ({ show = MAIN, edges = EDGES, hot = [], dim = [], dark = [], mint = [], tags = {}, tagTones = {}, flow = [], edgeTones = {}, packets = [], extra = [] } = {}) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({
    ...N[k],
    tone: hot.includes(k) ? 'accent' : dark.includes(k) ? 'dark' : mint.includes(k) ? 'mint' : dim.includes(k) ? 'dim' : 'stone',
    tag: tags[k], tagTone: tagTones[k],
  })),
  edges: edges.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    const t = edgeTones[`${a}-${b}`]
    return { from: a, to: b, tone: f ? 'accent' : t ?? (dim.includes(a) || dim.includes(b) || dark.includes(a) || dark.includes(b) ? 'dim' : undefined), flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}, ...extra]

export default {
  panelTitle: 'Thumbnail jobs',
  code: [
    '// producer: the web server',
    'queue.send({ photo: 981 })',
    'reply 202 Accepted            // user is done',
    '// consumer: every worker, forever',
    'loop:',
    '    job ← queue.receive()     // hidden for 30 s',
    '    makeThumbnail(job.photo)  // same key each time',
    '    queue.ack(job)            // now deleted',
    '    // no ack in 30 s → job reappears',
    '    // 5 failed tries → dead-letter queue',
  ],
  steps: [
    {
      title: 'Doing it all in the request',
      tag: 'Concept',
      body: [
        'A photo site makes thumbnails for every upload. Done inside the upload request, the user waits ~1 s for the resize, and if the thumbnail server is down or busy, the upload itself fails.',
        'The resize does not need to finish before we answer. It just needs to happen **soon and surely**.',
      ],
      picture: 'The ticket rail in a restaurant kitchen: waiters clip orders up and leave; cooks take the next ticket when they have a free hand.',
      lines: [1],
      scene: scene({
        show: ['web', 'w1', 's3'], edges: [['web', 'w1'], ['w1', 's3']],
        hot: ['web'], flow: [['web', 'w1']], tags: { web: 'waiting…' }, tagTones: { web: 'accent' },
        packets: [{ id: 'p981', from: 'web', to: 'w1', t: 0.5, label: 'resize 981' }],
      }),
      panel: [
        { label: 'upload reply', sub: 'includes the resize', value: '~1 s', hot: true },
        { label: 'if w1 is down', sub: '', value: 'upload fails' },
      ],
    },
    {
      title: 'Producer drops a job',
      tag: 'Producer',
      body: [
        'Put a **queue** in between. The web server (the producer) writes a small job, `{ photo: 981 }`, to the queue and immediately answers `202 Accepted`.',
        'The queue stores jobs durably on disk, so a job survives even if every worker is offline. The user\'s upload now takes ~5 ms extra instead of ~1 s.',
      ],
      lines: [2, 3],
      scene: scene({
        hot: ['queue'], flow: [['web', 'queue']],
        packets: [{ id: 'p981', from: 'web', to: 'queue', t: 0.55, label: '981' }],
        extra: [backlog(['979', '980', { v: '981', tone: 'accent' }])],
      }),
      panel: [
        { label: 'enqueue', sub: 'write + reply', value: '~5 ms', hot: true },
        { label: 'waiting', sub: 'jobs in queue', value: 3 },
      ],
    },
    {
      title: 'Consumers pull work',
      tag: 'Consumers',
      body: [
        'Three workers (the consumers) each ask the queue for the next job. Each worker runs 50 resizes at once, so the pool handles **150 jobs/s**.',
        'Normal traffic is 100 uploads/s, below capacity, so the queue stays almost empty: a job waits only milliseconds.',
      ],
      lines: [5, 6, 7],
      scene: scene({
        hot: ['w1', 'w2', 'w3'], flow: [['web', 'queue'], ['queue', 'w1'], ['queue', 'w2'], ['queue', 'w3']],
        tags: { w1: '50/s', w2: '50/s', w3: '50/s' },
        packets: [
          { id: 'p979', from: 'queue', to: 'w1', t: 0.6 }, { id: 'p980', from: 'queue', to: 'w2', t: 0.6 }, { id: 'p981', from: 'queue', to: 'w3', t: 0.6 },
        ],
        extra: [backlog([{ v: '', tone: 'ghost' }])],
      }),
      panel: [
        { label: 'incoming', sub: 'uploads per second', value: '100/s' },
        { label: 'capacity', sub: '3 workers × 50/s', value: '150/s', hot: true },
        { label: 'waiting', sub: 'jobs in queue', value: '~0' },
      ],
    },
    {
      title: 'A spike piles up',
      tag: 'Buffer',
      body: [
        'A celebrity posts and uploads jump to **400/s** for 30 s. Workers still finish 150/s, so the queue grows by 250 jobs every second: 250 × 30 = **7,500** jobs waiting.',
        'Nothing breaks. The web servers keep answering in ~5 ms; thumbnails just arrive later. The queue soaks up the spike like a reservoir.',
      ],
      lines: [2, 3],
      scene: scene({
        hot: ['queue'], flow: [['web', 'queue'], ['queue', 'w1'], ['queue', 'w2'], ['queue', 'w3']],
        tags: { web: '400/s', queue: '7,500' }, tagTones: { web: 'accent', queue: 'accent' },
        extra: [backlog(['1.5k', '3k', '4.5k', '6k', { v: '7.5k', tone: 'accent' }], { tone: 'blush' })],
      }),
      panel: [
        { label: 'incoming', sub: 'for 30 s', value: '400/s', hot: true },
        { label: 'capacity', sub: 'unchanged', value: '150/s' },
        { label: 'waiting', sub: '(400 − 150) × 30', value: '7,500', hot: true },
      ],
    },
    {
      title: 'Draining the backlog',
      tag: 'Drain',
      body: [
        'Traffic falls back to 100/s. Workers do 150/s, so the backlog shrinks by 50 jobs/s: 7,500 / 50 = **150 s** to empty. After 90 s, 3,000 are left.',
        'To drain faster, add workers: with 2 more (250/s) it shrinks by 150/s and empties in 50 s. Queue length is the signal autoscalers watch.',
      ],
      lines: [5, 6],
      scene: scene({
        hot: ['w1', 'w2', 'w3'], flow: [['queue', 'w1'], ['queue', 'w2'], ['queue', 'w3']],
        tags: { queue: '3,000' },
        extra: [backlog(['1k', '2k', { v: '3k', tone: 'accent' }], { tone: 'blush' })],
      }),
      panel: [
        { label: 'shrinks by', sub: '150 − 100', value: '50/s', hot: true },
        { label: 'time to empty', sub: '7,500 / 50', value: '150 s', hot: true },
        { label: 'with 5 workers', sub: '7,500 / 150', value: '50 s' },
      ],
    },
    {
      title: 'Ack when done',
      tag: 'Ack',
      body: [
        'When `w1` receives job 981 the queue does not delete it. It hides it for 30 s (the **visibility timeout**).',
        'After the thumbnail is safely written to S3, `w1` sends an **ack** and only then is the job deleted. A job is never lost just because a worker took it.',
      ],
      lines: [6, 7, 8],
      scene: scene({
        hot: ['w1'], mint: ['s3'], flow: [['w1', 's3'], ['w1', 'queue']],
        tags: { w1: '981' }, tagTones: { w1: 'accent' },
        packets: [{ id: 'ack', from: 'w1', to: 'queue', t: 0.45, tone: 'mint', label: 'ack 981' }],
        extra: [backlog([{ v: '982', tone: 'accent' }, '983', '984'])],
      }),
      panel: [
        { label: 'hidden for', sub: 'visibility timeout', value: '30 s' },
        { label: 'job 981', sub: 'acked → deleted', value: 'done', hot: true },
      ],
    },
    {
      title: 'Crash means retry',
      tag: 'Retry',
      body: [
        '`w2` takes job 982 and crashes halfway. No ack arrives. After the 30 s timeout the job becomes visible again and `w3` picks it up.',
        'That is an automatic **retry**, attempt 2 of up to 5. The user never notices beyond a slightly late thumbnail.',
      ],
      lines: [9],
      scene: scene({
        dark: ['w2'], hot: ['w3'], flow: [['queue', 'w3']],
        tags: { w2: 'down', w3: '982' }, tagTones: { w3: 'accent' },
        packets: [{ id: 'p982', from: 'queue', to: 'w3', t: 0.6, label: 'try 2' }],
        extra: [backlog(['983', '984', '985'])],
      }),
      panel: [
        { label: 'job 982', sub: 'no ack after 30 s', value: 'visible again', hot: true },
        { label: 'attempts', sub: 'max 5', value: '2 / 5' },
      ],
    },
    {
      title: 'Poison goes aside',
      tag: 'Dead letter',
      body: [
        'Job 983 points at a corrupt file. Every attempt fails. Retrying forever would waste workers and keep the bad job cycling.',
        'After 5 failed attempts the queue moves it to a **dead-letter queue** (DLQ). Engineers get an alert, look at it later, and can replay it after a fix.',
      ],
      lines: [10],
      scene: scene({
        show: [...MAIN, 'dlq'], hot: ['dlq'], dim: ['w2'], flow: [['queue', 'dlq']],
        tags: { dlq: '983' }, tagTones: { dlq: 'accent' },
        packets: [{ id: 'p983', from: 'queue', to: 'dlq', t: 0.55, tone: 'dark', label: '5 fails' }],
        extra: [backlog(['984', '985', '986'])],
      }),
      panel: [
        { label: 'job 983', sub: 'failed 5 times', value: 'to DLQ', hot: true },
        { label: 'DLQ size', sub: 'alert if > 0', value: 1 },
      ],
    },
    {
      title: 'At least once',
      tag: 'Result',
      body: [
        'Retries mean a job can run twice: `w2` may have written the thumbnail just before crashing, then `w3` did it again. Queues promise **at-least-once** delivery, so consumers must be idempotent.',
        'Here that is easy: both runs write the same key, `thumbs/982.jpg`, so the second write is harmless. The price of the queue: one more system to run and work that finishes later, in return for 5 ms replies and a spike buffer.',
      ],
      lines: [7],
      scene: scene({
        show: [...MAIN, 'dlq'], mint: ['s3'], hot: ['w3'], dim: ['w2'],
        flow: [['w3', 's3']], edgeTones: { 'w2-s3': 'ghost' },
        tags: { s3: 'thumbs/982.jpg' }, tagTones: { s3: 'dark' },
        packets: [{ id: 'p982', from: 'w3', to: 's3', t: 0.5, tone: 'mint', label: 'write again' }],
        extra: [backlog(['984', '985', '986'])],
      }),
      panel: [
        { label: 'delivery', sub: 'may repeat', value: 'at least once', hot: true },
        { label: 'consumer', sub: 'same key, same result', value: 'idempotent', hot: true },
        { label: 'reply time', sub: 'was ~1 s', value: '~5 ms' },
      ],
    },
  ],
}
