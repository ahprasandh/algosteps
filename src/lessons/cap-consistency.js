// CAP & consistency: three replicas of a concert's seat count, split by a network partition.
const N = {
  ana: { id: 'ana', x: -340, y: 20, label: 'Ana', size: 40 },
  r1: { id: 'r1', x: -160, y: -85, label: 'r1', size: 48, h: 26 },
  r2: { id: 'r2', x: -160, y: 130, label: 'r2', size: 48, h: 26 },
  r3: { id: 'r3', x: 130, y: 20, label: 'r3', size: 48, h: 26 },
  ben: { id: 'ben', x: 310, y: 20, label: 'Ben', size: 40 },
}
const EDGES = [['ana', 'r1'], ['r1', 'r2'], ['r1', 'r3'], ['r2', 'r3'], ['r3', 'ben']]
const SPLIT = [['r1', 'r3'], ['r2', 'r3']]

// tones: per-node tone; tags: text or [text, tone]; flow: active edges; cut: broken edges.
const scene = ({ tones = {}, tags = {}, flow = [], cut = [], packets = [], split = false }) => [{
  type: 'graph', id: 'sys',
  nodes: Object.keys(N).map((k) => {
    const [tag, tagTone] = Array.isArray(tags[k]) ? tags[k] : [tags[k]]
    return { ...N[k], tone: tones[k] || 'stone', tag, tagTone }
  }),
  edges: EDGES.map(([a, b]) => {
    const same = (x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a)
    const f = flow.find(same)
    return { from: a, to: b, tone: f ? 'accent' : cut.some(same) ? 'ghost' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}, ...(split ? [{ type: 'text', id: 'split', at: [-10, 150], text: '// network split //', cls: 'blabel' }] : [])]

export default {
  panelTitle: 'Seats left',
  code: [
    'write(key, value):',
    '    send to all N replicas          // N = 3',
    '    ok once W replicas ack          // W = 2',
    'read(key):',
    '    ask R replicas, keep newest     // R = 2',
    'on network partition:',
    '    CP: minority side refuses',
    '    AP: every side answers, merge later',
    'strong reads need R + W > N',
  ],
  steps: [
    {
      title: 'Three copies of one number',
      tag: 'Concept',
      body: [
        'A ticket site tracks `seats` for a small gig: **5** left. To survive a dead machine, the value is kept on **3 replicas**: `r1` and `r2` in one data centre, `r3` in another.',
        'Ana talks to `r1`, Ben talks to `r3`. As long as the copies agree, nobody can tell there are three.',
      ],
      picture: 'Three box offices selling the same seats, keeping their tallies in sync by phone.',
      lines: [1, 2],
      scene: scene({ tones: { r1: 'blush', r2: 'blush', r3: 'blush' }, tags: { r1: 'seats 5', r2: 'seats 5', r3: 'seats 5' } }),
      panel: [
        { label: 'r1', sub: 'DC east', value: 5 },
        { label: 'r2', sub: 'DC east', value: 5 },
        { label: 'r3', sub: 'DC west', value: 5 },
      ],
    },
    {
      title: 'A write is copied',
      tag: 'Replicate',
      body: [
        'Ana buys one seat. `r1` sets `seats = 4` and sends the change to the other two replicas.',
        'A few milliseconds later all three say **4**. This copying is called **replication**.',
      ],
      lines: [2, 3],
      scene: scene({
        tones: { ana: 'accent', r1: 'accent' }, tags: { r1: ['seats 4', 'accent'], r2: 'seats 4', r3: 'seats 4' },
        flow: [['ana', 'r1'], ['r1', 'r2'], ['r1', 'r3']],
        packets: [{ id: 'p1', from: 'r1', to: 'r2', t: 0.4, label: '4' }, { id: 'p2', from: 'r1', to: 'r3', t: 0.6, label: '4' }],
      }),
      panel: [
        { label: 'r1', sub: 'took the sale', value: 4, hot: true },
        { label: 'r2', sub: 'copied', value: 4 },
        { label: 'r3', sub: 'copied', value: 4 },
      ],
    },
    {
      title: 'The link breaks',
      tag: 'Partition',
      body: [
        'The cable between the two data centres fails. Every server is still running, but `r3` can no longer reach `r1` or `r2`.',
        'This is a **network partition**. At scale it is not *if* but *when*, so the P in CAP is not optional.',
      ],
      lines: [6],
      scene: scene({ tones: { r3: 'accent' }, tags: { r1: 'seats 4', r2: 'seats 4', r3: ['alone', 'accent'] }, cut: SPLIT, split: true }),
      panel: [
        { label: 'east side', sub: 'r1 + r2', value: '2 of 3' },
        { label: 'west side', sub: 'r3', value: '1 of 3', hot: true },
      ],
    },
    {
      title: 'The two sides drift',
      tag: 'Stale',
      body: [
        'Ana buys another seat. `r1` and `r2` now say **3**, but the update cannot cross the split, so `r3` still says **4**.',
        'Now Ben asks `r3` to buy a seat. `r3` cannot check with anyone. It has to decide alone.',
      ],
      lines: [6],
      scene: scene({
        tones: { r3: 'accent', ben: 'accent', r1: 'blush', r2: 'blush' }, tags: { r1: 'seats 3', r2: 'seats 3', r3: ['seats 4 ?', 'accent'] },
        cut: SPLIT, split: true, flow: [['ben', 'r3']],
        packets: [{ id: 'b', from: 'ben', to: 'r3', t: 0.45, label: 'buy 1' }],
      }),
      panel: [
        { label: 'r1, r2', sub: 'true value', value: 3 },
        { label: 'r3', sub: 'stale copy', value: 4, hot: true },
      ],
    },
    {
      title: 'Choice 1: refuse (CP)',
      tag: 'Consistency',
      body: [
        'A **CP** system keeps the answer correct. `r3` is a minority (1 of 3), so it refuses: Ben gets an error and must retry later.',
        'The east side holds 2 of 3 replicas and keeps serving Ana. Nobody ever sees a wrong count, but Ben lost **availability**.',
      ],
      lines: [7],
      scene: scene({
        tones: { r3: 'dark', ben: 'accent' }, tags: { r1: 'seats 3', r2: 'seats 3', r3: 'refuse' },
        cut: SPLIT, split: true, flow: [['r3', 'ben']],
        packets: [{ id: 'b', from: 'r3', to: 'ben', t: 0.55, tone: 'dark', label: 'error' }],
      }),
      panel: [
        { label: 'Ben', sub: 'request', value: 'error', hot: true },
        { label: 'seats', sub: 'everywhere it is read', value: 3 },
      ],
    },
    {
      title: 'Choice 2: answer (AP)',
      tag: 'Availability',
      body: [
        'An **AP** system always answers. `r3` sells Ben a seat from its stale 4 and records **3**.',
        'Both sides now say 3, but 3 seats have been sold in total, so the truth is 2. The copies have quietly **diverged**.',
      ],
      lines: [8],
      scene: scene({
        tones: { r3: 'accent', ben: 'mint' }, tags: { r1: 'seats 3', r2: 'seats 3', r3: ['seats 3', 'accent'] },
        cut: SPLIT, split: true, flow: [['r3', 'ben']],
        packets: [{ id: 'b', from: 'r3', to: 'ben', t: 0.55, tone: 'mint', label: 'ok' }],
      }),
      panel: [
        { label: 'r1, r2', sub: 'saw 2 sales', value: 3 },
        { label: 'r3', sub: 'saw 2 sales', value: 3 },
        { label: 'truth', sub: '5 − 3 sold', value: 2, hot: true },
      ],
    },
    {
      title: 'Heal and converge',
      tag: 'Eventual',
      body: [
        'The link comes back. The replicas swap the sales each side recorded and merge them: 5 − 3 = **2** everywhere.',
        'That is **eventual consistency**: copies may disagree for a while, but settle once they can talk. Simply keeping the "latest" value would have lost Ben\'s sale.',
      ],
      lines: [8],
      scene: scene({
        tones: { r1: 'mint', r2: 'mint', r3: 'mint' }, tags: { r1: 'seats 2', r2: 'seats 2', r3: 'seats 2' },
        flow: [['r1', 'r3'], ['r3', 'r2']],
        packets: [{ id: 'p2', from: 'r1', to: 'r3', t: 0.5, label: 'Ana' }, { id: 'p1', from: 'r3', to: 'r2', t: 0.5, label: 'Ben' }],
      }),
      panel: [
        { label: 'r1', sub: 'merged', value: 2 },
        { label: 'r2', sub: 'merged', value: 2 },
        { label: 'r3', sub: 'merged', value: 2, hot: true },
      ],
    },
    {
      title: 'Quorums: R + W > N',
      tag: 'Quorum',
      body: [
        'A middle path: with N = 3, a write succeeds once **W = 2** replicas store it, and a read asks **R = 2** replicas and keeps the newest version.',
        'Ana writes `seats = 1` (version 5); `r3` lags on version 4. Ben\'s read hits `r3` and `r2`. Since 2 + 2 > 3, at least one of them has the new write, so Ben sees **1**.',
      ],
      lines: [3, 5, 9],
      scene: scene({
        tones: { r1: 'blush', r2: 'accent', r3: 'accent', ben: 'mint' }, tags: { r1: '1 · v5', r2: ['1 · v5', 'accent'], r3: '2 · v4' },
        flow: [['r3', 'r2'], ['r3', 'ben']],
        packets: [{ id: 'p1', from: 'r2', to: 'r3', t: 0.45, label: 'v5' }, { id: 'b', from: 'r3', to: 'ben', t: 0.55, tone: 'mint', label: '1' }],
      }),
      panel: [
        { label: 'W', sub: 'r1 + r2 stored v5', value: 2 },
        { label: 'R', sub: 'asked r2 + r3', value: 2 },
        { label: 'R + W', sub: 'must beat N = 3', value: 4, hot: true },
      ],
    },
    {
      title: 'Pick per feature',
      tag: 'Result',
      body: [
        'CAP says: when the network splits, you get **consistency or availability**, not both. Without a split you still trade latency: waiting for 2 of 3 acks is slower than 1.',
        'So choose per feature, not per company: seat booking and payments should be CP; like counts, feeds and carts can be AP and settle later.',
      ],
      lines: [6, 7, 8, 9],
      scene: scene({ tones: { ana: 'dark', ben: 'blush' }, tags: { ana: 'CP: seats', ben: ['AP: likes', 'quiet'] } }),
      panel: [
        { label: 'CP', sub: 'bookings, payments', value: 'correct', hot: true },
        { label: 'AP', sub: 'likes, feeds, carts', value: 'always up' },
        { label: 'write cost', sub: 'W = 2 of 3', value: '2nd ack' },
      ],
    },
  ],
}
