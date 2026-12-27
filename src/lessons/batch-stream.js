// Batch vs stream: the same click events counted by a nightly map/reduce job and by an always-on stream job.
const N = {
  app: { id: 'app', x: -360, y: 40, label: 'app', size: 44 },
  s3: { id: 's3', x: -210, y: -90, label: 'files', size: 50, h: 28 },
  m1: { id: 'm1', x: -60, y: -190, label: 'm1', size: 38 },
  m2: { id: 'm2', x: -60, y: -100, label: 'm2', size: 38 },
  m3: { id: 'm3', x: -60, y: -10, label: 'm3', size: 38 },
  r1: { id: 'r1', x: 90, y: -150, label: 'r1', size: 40 },
  r2: { id: 'r2', x: 90, y: -50, label: 'r2', size: 40 },
  out: { id: 'out', x: 240, y: -100, label: 'report', size: 56, h: 24 },
  kafka: { id: 'kafka', x: -210, y: 160, label: 'log', size: 50, h: 22 },
  proc: { id: 'proc', x: -10, y: 160, label: 'stream', size: 56, h: 24 },
  dash: { id: 'dash', x: 190, y: 160, label: 'dash', size: 48 },
}
const EDGES = [
  ['app', 's3'], ['s3', 'm1'], ['s3', 'm2'], ['s3', 'm3'],
  ['m1', 'r1'], ['m1', 'r2'], ['m2', 'r1'], ['m2', 'r2'], ['m3', 'r1'], ['m3', 'r2'],
  ['r1', 'out'], ['r2', 'out'],
  ['app', 'kafka'], ['kafka', 'proc'], ['proc', 'dash'],
]
const BATCH = ['s3', 'm1', 'm2', 'm3', 'r1', 'r2', 'out']
const STREAM = ['kafka', 'proc', 'dash']

// Per-minute window counts kept by the stream job.
const windows = (cells, hot) => ({
  type: 'array', id: 'win', at: [-150, 250], title: 'views/min', labels: ['12:00', '12:01', '12:02'],
  cells, hot: hot === undefined ? [] : [hot],
})

// `tone` map per node (`dim` list fades a whole path), `tags`, `flow` edges [from, to, tone?], `packets`, extra layers.
const scene = ({ tone = {}, dim = [], tags = {}, tagTone = {}, flow = [], edge = {}, packets = [], extra = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: Object.keys(N).map((k) => ({ ...N[k], tone: tone[k] || (dim.includes(k) ? 'dim' : 'stone'), tag: tags[k], tagTone: tagTone[k] })),
  edges: EDGES.map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    const faded = dim.includes(a) || dim.includes(b)
    return { from: a, to: b, tone: f ? f[2] || 'accent' : edge[`${a}-${b}`] || (faded ? 'dim' : undefined), flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}, ...extra]

export default {
  panelTitle: 'Click events',
  code: [
    '// batch: once a night at 02:00',
    'for file in yesterday’s 24 files:      // map',
    '    for click in file: emit(click.product, 1)',
    'group pairs by product                 // shuffle',
    'for product, ones in groups: write(product, sum(ones))  // reduce',
    '',
    '// stream: always running',
    'for click in log:',
    '    window ← minute of click.eventTime',
    '    counts[window] += 1',
    '    close windows older than watermark (now − 30 s)',
  ],
  steps: [
    {
      title: 'Two ways to count',
      tag: 'Concept',
      body: [
        'A shop logs every product view: about **1.2 million** events a day, roughly 14 per second on average.',
        'We want "views per product". **Batch** processing collects the events and crunches them all later. **Stream** processing updates the answer as each event arrives.',
      ],
      picture: 'Batch is running the dishwasher once a night; stream is rinsing each plate the moment you put it down.',
      lines: [1, 7],
      scene: scene({ tone: { app: 'accent' }, tags: { s3: 'batch', proc: 'stream' }, tagTone: { s3: 'quiet', proc: 'quiet' } }),
      panel: [
        { label: 'events', sub: 'per day', value: '1.2 M', hot: true },
        { label: 'average rate', sub: '1.2 M ÷ 86,400 s', value: '~14/s' },
      ],
    },
    {
      title: 'Batch: let files pile up',
      tag: 'Batch',
      body: [
        'All day, the app appends events to files in object storage, one file per hour: **24 files** of about 50,000 events each.',
        'Nothing is computed yet. The data just sits there, cheap and durable, until the nightly job runs.',
      ],
      lines: [1],
      scene: scene({ dim: STREAM, tone: { s3: 'accent' }, tags: { s3: '24 files' }, flow: [['app', 's3']], packets: [{ id: 'e', from: 'app', to: 's3', t: 0.55, label: 'events' }] }),
      panel: [
        { label: 'files', sub: 'one per hour', value: 24, hot: true },
        { label: 'per file', sub: '1.2 M ÷ 24', value: '50,000' },
      ],
    },
    {
      title: 'Map: split the work',
      tag: 'Map',
      body: [
        'At 02:00 the job starts 3 **mappers**. Each reads 8 files (400,000 events) and turns every event into a pair `(product, 1)`.',
        'Each mapper also pre-adds its own pairs, so it sends out one partial count per product instead of 400,000 tiny pairs.',
      ],
      lines: [2, 3],
      scene: scene({ dim: STREAM, tone: { m1: 'accent', m2: 'accent', m3: 'accent' }, tags: { m1: '8 files', m2: '8 files', m3: '8 files' }, flow: [['s3', 'm1'], ['s3', 'm2'], ['s3', 'm3']] }),
      panel: [
        { label: 'mappers', sub: 'in parallel', value: 3, hot: true },
        { label: 'events each', sub: '8 × 50,000', value: '400,000' },
      ],
    },
    {
      title: 'Shuffle and reduce',
      tag: 'Reduce',
      body: [
        'The **shuffle** sends every pair for the same product to the same reducer: hash(product) picks r1 or r2. So all "mug" counts meet in one place.',
        'Each reducer adds up its products and writes the report. By 02:20 it says: mug, **18,400** views.',
      ],
      lines: [4, 5],
      scene: scene({ dim: STREAM, tone: { r1: 'accent', r2: 'accent', out: 'mint' }, tags: { r1: 'mug', out: '02:20' }, flow: [['m1', 'r1'], ['m2', 'r1'], ['m3', 'r1'], ['m1', 'r2'], ['m2', 'r2'], ['m3', 'r2'], ['r1', 'out'], ['r2', 'out']] }),
      panel: [
        { label: 'mug', sub: 'views yesterday', value: '18,400', hot: true },
        { label: 'job time', sub: '02:00 → 02:20', value: '20 min' },
        { label: 'freshness', sub: 'oldest event counted', value: '~26 h' },
      ],
    },
    {
      title: 'Stream: never stop',
      tag: 'Stream',
      body: [
        'Now the stream path. Each event goes into an append-only **log** (like Kafka) and a stream job reads it one event at a time, all day long.',
        'It keeps a small running count in memory and saves checkpoints, so after a crash it resumes from the last saved position in the log.',
      ],
      lines: [7, 8],
      scene: scene({ dim: BATCH, tone: { kafka: 'accent', proc: 'accent' }, tags: { kafka: '14/s' }, flow: [['app', 'kafka'], ['kafka', 'proc']], packets: [{ id: 'e', from: 'kafka', to: 'proc', t: 0.5, label: 'view' }] }),
      panel: [
        { label: 'rate', sub: 'average', value: '~14/s', hot: true },
        { label: 'latency', sub: 'event → count', value: '< 1 s' },
      ],
    },
    {
      title: 'Count in windows',
      tag: 'Window',
      body: [
        'An endless stream has no "end" to sum up to, so we cut it into **windows**. Here: tumbling 1-minute windows, back to back, no overlap.',
        'The 12:00 window saw **840** views (14/s × 60 s). The 12:02 window is still open and growing.',
      ],
      lines: [9, 10],
      scene: scene({ dim: BATCH, tone: { proc: 'accent' }, tags: { dash: '840' }, flow: [['kafka', 'proc'], ['proc', 'dash']], extra: [windows([{ v: 840, tone: 'dark' }, { v: 860, tone: 'dark' }, 25], 2)] }),
      panel: [
        { label: '12:00 window', sub: '14/s × 60 s', value: 840, hot: true },
        { label: '12:02 window', sub: 'still open', value: '25…' },
      ],
    },
    {
      title: 'A late event',
      tag: 'Late data',
      body: [
        'A phone on a train sends a view that happened at **12:00:55** but reaches us at 12:01:10. We count it by **event time** (when it happened), not by arrival time.',
        'A **watermark** says "events older than now − 30 s are probably all in". So the 12:00 window stays open until 12:01:30, and this event makes it **841**.',
      ],
      lines: [9, 10, 11],
      scene: scene({ dim: BATCH, tone: { proc: 'accent' }, tags: { proc: '12:00:55' }, tagTone: { proc: 'accent' }, flow: [['kafka', 'proc']], packets: [{ id: 'e', from: 'kafka', to: 'proc', t: 0.5, label: 'late' }], extra: [windows([{ v: 841, tone: 'accent' }, { v: 860, tone: 'dark' }, 25], 0)] }),
      panel: [
        { label: 'happened', sub: 'event time', value: '12:00:55', hot: true },
        { label: 'arrived', sub: 'processing time', value: '12:01:10' },
        { label: '12:00 window', sub: 'closes 12:01:30', value: 841 },
      ],
    },
    {
      title: 'Too late for the window',
      tag: 'Late data',
      body: [
        'Another phone was offline for a while: its 12:00:40 view arrives at 12:03:05, long after the watermark closed the window.',
        'The stream job can drop it or send it to a side output for corrections. The nightly batch still counts it, because it reads every file in full by event time. Many systems run both: **stream for fast**, **batch for exact**.',
      ],
      lines: [11, 2],
      scene: scene({ tone: { proc: 'blush', s3: 'accent' }, tags: { proc: '12:00 shut', s3: 'kept' }, tagTone: { s3: 'accent' }, flow: [['app', 's3'], ['kafka', 'proc', 'dim']], packets: [{ id: 'e', from: 'kafka', to: 'proc', t: 0.55, tone: 'dark', label: 'too late' }, { id: 'b', from: 'app', to: 's3', t: 0.6, tone: 'mint', label: '12:00:40' }], extra: [windows([{ v: 841, tone: 'dark' }, { v: 860, tone: 'dark' }, 852])] }),
      panel: [
        { label: 'arrived', sub: 'event time 12:00:40', value: '12:03:05', hot: true },
        { label: 'stream 12:00', sub: 'window closed', value: 841 },
        { label: 'batch', sub: 'counts it tonight', value: '+1' },
      ],
    },
    {
      title: 'Which to use',
      tag: 'Result',
      body: [
        '**Batch**: simple, cheap, easy to rerun after a bug, exact, but the answer is hours old. Good for reports, billing and training data.',
        '**Stream**: answers in about a second, but you must handle windows, late events, state and checkpoints. Good for dashboards, alerts and fraud checks.',
      ],
      lines: [1, 7],
      scene: scene({ tone: { out: 'mint', dash: 'mint' }, tags: { out: '~26 h old', dash: '~1 s old' }, extra: [windows([{ v: 841, tone: 'dark' }, { v: 860, tone: 'dark' }, { v: 852, tone: 'dark' }])] }),
      panel: [
        { label: 'batch', sub: 'staleness', value: 'hours', hot: true },
        { label: 'stream', sub: 'staleness', value: '~1 s' },
        { label: 'both', sub: 'same 1.2 M events/day', value: '' },
      ],
    },
  ],
}
