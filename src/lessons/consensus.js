// Consensus (Raft-like): five servers elect a leader, replicate one write, survive a leader crash.
const N = {
  n1: { id: 'n1', x: 0, y: -170, label: 'n1', size: 44, h: 24 },
  n2: { id: 'n2', x: 170, y: -55, label: 'n2', size: 44, h: 24 },
  n3: { id: 'n3', x: 105, y: 135, label: 'n3', size: 44, h: 24 },
  n4: { id: 'n4', x: -105, y: 135, label: 'n4', size: 44, h: 24 },
  n5: { id: 'n5', x: -170, y: -55, label: 'n5', size: 44, h: 24 },
  app: { id: 'app', x: 330, y: 170, label: 'app', size: 40 },
}
const SERVERS = ['n1', 'n2', 'n3', 'n4', 'n5']
const RING = [['n1', 'n2'], ['n2', 'n3'], ['n3', 'n4'], ['n4', 'n5'], ['n5', 'n1']]

// hub: the leader/candidate; edges fan out from it. client: which server the app talks to.
// tones / tags per node (tag may be [text, tone]); flow: edges that animate; cut: edges drawn dashed.
const scene = ({ hub = null, client = null, tones = {}, tags = {}, flow = [], cut = [], packets = [] }) => {
  const pairs = hub ? SERVERS.filter((k) => k !== hub).map((k) => [hub, k]) : RING
  if (client) pairs.push(['app', client])
  return [{
    type: 'graph', id: 'sys',
    nodes: Object.keys(N).map((k) => {
      const [tag, tagTone] = Array.isArray(tags[k]) ? tags[k] : [tags[k]]
      return { ...N[k], tone: tones[k] || 'stone', tag, tagTone }
    }),
    edges: pairs.map(([a, b]) => {
      const same = (x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a)
      const f = flow.find(same)
      return { from: a, to: b, tone: f ? 'accent' : cut.some(same) ? 'ghost' : hub ? undefined : 'dim', flow: f ? (f[0] === a ? true : 'back') : undefined }
    }),
    packets,
  }]
}
const out = (from, label, to = SERVERS.filter((k) => k !== from), t = 0.45, tone) =>
  to.map((k) => ({ id: `p${k}`, from, to: k, t, label, tone }))

export default {
  panelTitle: 'Cluster',
  code: [
    'every server starts as a follower',
    'on election timeout (random 150–300 ms):',
    '    term ← term + 1; vote for self',
    '    ask every server for its vote',
    '    if votes ≥ majority: become leader',
    'leader, on a client write:',
    '    append to own log, send to followers',
    '    once a majority stored it: commit, reply',
    'on seeing a higher term: step down',
  ],
  steps: [
    {
      title: 'Five servers, one story',
      tag: 'Concept',
      body: [
        'A config store runs on **5 servers**. Each keeps a log of writes, and every log must list the same writes in the same order.',
        'The trick is to let one **leader** decide the order. Any decision needs a **majority**: 3 of 5. So the cluster keeps working with 2 servers dead.',
      ],
      picture: 'A committee that elects a chair, and only acts when at least half the members are in the room.',
      lines: [1],
      scene: scene({ tags: { n1: 'T0', n2: 'T0', n3: 'T0', n4: 'T0', n5: 'T0' } }),
      panel: [
        { label: 'servers', sub: '', value: 5 },
        { label: 'majority', sub: '⌊5/2⌋ + 1', value: 3, hot: true },
        { label: 'can lose', sub: 'and keep going', value: 2 },
      ],
    },
    {
      title: 'A timer runs out',
      tag: 'Timeout',
      body: [
        'No leader means no heartbeats. Each follower waits a **random** timeout between 150 and 300 ms, so they rarely fire together.',
        '`n3` drew 160 ms and fires first. It starts **term 1**, becomes a candidate and votes for itself.',
      ],
      lines: [2, 3],
      scene: scene({
        tones: { n3: 'accent' },
        tags: { n1: '240 ms', n2: '210 ms', n3: ['T1 cand', 'accent'], n4: '280 ms', n5: '190 ms' },
      }),
      panel: [
        { label: 'term', sub: 'started by n3', value: 1, hot: true },
        { label: 'votes', sub: 'its own', value: '1 / 3' },
      ],
    },
    {
      title: 'Win a majority',
      tag: 'Election',
      body: [
        '`n3` asks everyone for a vote. Each server gives at most **one vote per term**, to the first candidate that asks.',
        '`n1`, `n2` and `n4` say yes. With its own vote that is 4, more than the 3 needed, so `n3` is **leader** for term 1. `n5`\'s reply does not matter.',
      ],
      lines: [4, 5],
      scene: scene({
        hub: 'n3', tones: { n3: 'accent', n1: 'blush', n2: 'blush', n4: 'blush' },
        tags: { n1: 'T1', n2: 'T1', n3: ['leader T1', 'accent'], n4: 'T1' },
        flow: [['n1', 'n3'], ['n2', 'n3'], ['n4', 'n3']],
        packets: out('n3', 'yes', ['n1', 'n2', 'n4'], 0.55).map((p) => ({ ...p, from: p.to, to: 'n3', t: 0.35 })),
      }),
      panel: [
        { label: 'term', sub: '', value: 1 },
        { label: 'votes', sub: 'n3, n1, n2, n4', value: '4 / 3', hot: true },
        { label: 'leader', sub: '', value: 'n3' },
      ],
    },
    {
      title: 'Leader takes a write',
      tag: 'Replicate',
      body: [
        'The app sends `x = 5`. Only the leader accepts writes. `n3` appends it to its log at **index 1**, still uncommitted.',
        'It then sends the entry to all four followers in an **AppendEntries** message, which doubles as a heartbeat.',
      ],
      lines: [6, 7],
      scene: scene({
        hub: 'n3', client: 'n3', tones: { n3: 'accent', app: 'blush' },
        tags: { n3: ['1: x=5', 'accent'] },
        flow: [['app', 'n3'], ['n3', 'n1'], ['n3', 'n2'], ['n3', 'n4'], ['n3', 'n5']],
        packets: out('n3', 'x=5', ['n1', 'n2', 'n4', 'n5'], 0.62),
      }),
      panel: [
        { label: 'leader log', sub: 'index 1', value: 'x=5', hot: true },
        { label: 'committed', sub: 'up to index', value: 0 },
      ],
    },
    {
      title: 'Commit on a majority',
      tag: 'Commit',
      body: [
        '`n1` and `n2` store the entry and reply first. Leader plus 2 followers is **3 of 5**, so index 1 is **committed**: it can never be lost, even if 2 servers die.',
        'The leader applies `x = 5` and answers the app. `n4` catches up a moment later; `n5` had a network hiccup and missed it.',
      ],
      lines: [8],
      scene: scene({
        hub: 'n3', client: 'n3', tones: { n3: 'accent', n1: 'mint', n2: 'mint', app: 'mint' },
        tags: { n1: 'x=5', n2: 'x=5', n3: ['x=5 ✓', 'accent'], n4: ['x=5', 'quiet'], n5: ['empty', 'quiet'] },
        flow: [['n1', 'n3'], ['n2', 'n3'], ['n3', 'app']],
        cut: [['n3', 'n5']],
        packets: [
          { id: 'pn1', from: 'n1', to: 'n3', t: 0.5, label: 'ok', tone: 'mint' },
          { id: 'pn2', from: 'n2', to: 'n3', t: 0.5, label: 'ok', tone: 'mint' },
          { id: 'c', from: 'n3', to: 'app', t: 0.55, label: 'done', tone: 'mint' },
        ],
      }),
      panel: [
        { label: 'stored', sub: 'n3, n1, n2', value: '3 / 5', hot: true },
        { label: 'committed', sub: 'up to index', value: 1 },
        { label: 'n5', sub: 'missed it', value: 'behind' },
      ],
    },
    {
      title: 'The leader crashes',
      tag: 'Failure',
      body: [
        '`n3` loses power. Heartbeats stop, and the app\'s next write has nowhere to go.',
        'The followers do not know it crashed; they only notice **silence**. Each one\'s random timer starts running out.',
      ],
      lines: [2],
      scene: scene({
        hub: 'n3', client: 'n3', tones: { n3: 'dark' },
        tags: { n3: 'down', n1: '170 ms', n2: '260 ms', n4: '230 ms', n5: '290 ms' },
        cut: [['n3', 'n1'], ['n3', 'n2'], ['n3', 'n4'], ['n3', 'n5'], ['n3', 'app']],
      }),
      panel: [
        { label: 'leader', sub: 'term 1', value: 'down', hot: true },
        { label: 'alive', sub: 'still ≥ 3', value: '4 / 5' },
      ],
    },
    {
      title: 'New term, new leader',
      tag: 'Election',
      body: [
        '`n1` times out first (170 ms), starts **term 2** and asks for votes. A server only votes for a candidate whose log is at least as complete as its own.',
        '`n2`, `n4` and `n5` agree: 4 votes. Had `n5` run instead, its empty log would have lost; a server missing a committed write can never lead.',
      ],
      lines: [3, 4, 5],
      scene: scene({
        hub: 'n1', tones: { n1: 'accent', n2: 'blush', n4: 'blush', n5: 'blush', n3: 'dark' },
        tags: { n1: ['leader T2', 'accent'], n2: 'T2', n3: 'down', n4: 'T2', n5: 'T2' },
        flow: [['n2', 'n1'], ['n4', 'n1'], ['n5', 'n1']],
        cut: [['n1', 'n3']],
        packets: ['n2', 'n4', 'n5'].map((k) => ({ id: `p${k}`, from: k, to: 'n1', t: 0.45, label: 'yes' })),
      }),
      panel: [
        { label: 'term', sub: 'started by n1', value: 2, hot: true },
        { label: 'votes', sub: 'n1, n2, n4, n5', value: '4 / 3' },
        { label: 'leader', sub: '', value: 'n1' },
      ],
    },
    {
      title: 'The old leader returns',
      tag: 'Terms',
      body: [
        '`n3` reboots still believing it leads **term 1**. The first message it sees carries **term 2**, a higher number, so it steps down and follows `n1`.',
        'Terms are how stale leaders are fenced off. Meanwhile `n1` sends `n5` the entry it missed, and the app now writes to `n1`.',
      ],
      lines: [9],
      scene: scene({
        hub: 'n1', client: 'n1', tones: { n1: 'accent', n3: 'blush', n5: 'blush' },
        tags: { n1: ['leader T2', 'accent'], n3: 'T1 → T2', n5: 'x=5' },
        flow: [['n1', 'n3'], ['n1', 'n5'], ['app', 'n1']],
        packets: [
          { id: 'pn3', from: 'n1', to: 'n3', t: 0.5, label: 'T2' },
          { id: 'pn5', from: 'n1', to: 'n5', t: 0.5, label: 'x=5' },
        ],
      }),
      panel: [
        { label: 'n3', sub: 'saw higher term', value: 'follower', hot: true },
        { label: 'n5', sub: 'caught up', value: 'index 1' },
        { label: 'logs', sub: 'all five', value: 'equal' },
      ],
    },
    {
      title: 'What consensus costs',
      tag: 'Result',
      body: [
        'With **2f + 1** servers the cluster survives **f** failures: 5 servers tolerate 2. Every write waits for one round trip to a majority, and a failover pauses writes for roughly one timeout (~150–300 ms).',
        'Tools like etcd, ZooKeeper and Consul do this so your services can share a leader, locks and config safely.',
      ],
      lines: [5, 8],
      scene: scene({
        hub: 'n1', client: 'n1', tones: { n1: 'accent', n2: 'mint', n3: 'mint', n4: 'mint', n5: 'mint' },
        tags: { n1: ['leader T2', 'accent'] },
      }),
      panel: [
        { label: 'servers', sub: '2f + 1', value: 5 },
        { label: 'failures ok', sub: 'f', value: 2, hot: true },
        { label: 'write', sub: 'leader + 2 acks', value: '1 RTT' },
        { label: 'failover', sub: 'one timeout', value: '~0.3 s' },
      ],
    },
  ],
}
