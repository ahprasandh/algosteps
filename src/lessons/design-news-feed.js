// Case study: a news feed. Top row = read side (bob asks for his feed), middle = write side
// (ana posts), and the per-user feed lists in the cache are drawn as chains (newest first).
const N = {
  star: { id: 'star', x: -340, y: -130, label: 'star', size: 44 },
  ana: { id: 'ana', x: -340, y: 10, label: 'ana', size: 42 },
  post: { id: 'post', x: -200, y: 10, label: 'post', size: 46 },
  pdb: { id: 'pdb', x: -60, y: -130, label: 'posts', size: 52, h: 30 },
  fan: { id: 'fan', x: -60, y: 10, label: 'fanout', size: 52 },
  feeds: { id: 'feeds', x: 80, y: 10, label: 'feeds', size: 50, h: 22 },
  feed: { id: 'feed', x: 80, y: -130, label: 'feed', size: 46 },
  bob: { id: 'bob', x: 220, y: -130, label: 'bob', size: 42 },
}
const EDGES = [['star', 'post'], ['ana', 'post'], ['post', 'pdb'], ['post', 'fan'], ['fan', 'feeds'], ['feed', 'feeds'], ['feed', 'pdb'], ['bob', 'feed']]
const ALL = Object.keys(N)
const NOSTAR = ALL.filter((k) => k !== 'star')

const scene = ({ show = NOSTAR, hot = [], dim = [], dark = [], mint = [], tags = {}, flow = [], packets = [], lists }) => [{
  type: 'graph', id: 'sys',
  nodes: show.map((k) => ({
    ...N[k], tag: tags[k],
    tone: hot.includes(k) ? 'accent' : mint.includes(k) ? 'mint' : dark.includes(k) ? 'dark' : dim.includes(k) ? 'dim' : 'stone',
  })),
  edges: EDGES.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    const faded = dim.includes(a) || dim.includes(b)
    return { from: a, to: b, tone: f ? 'accent' : faded ? 'dim' : undefined, flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}, ...(lists ? [{ type: 'buckets', id: 'lists', at: [10, 120], cell: 42, gap: 36, slotText: ['bob', 'cy', 'dee'], ...lists }] : [])]

// Feed lists in the cache (post ids, newest first). p9 is ana's new post.
const OLD = [['p7', 'p4'], ['p8', 'p5'], ['p6', 'p3']]
const WITH_P9 = OLD.map((c) => [{ v: 'p9', tone: 'accent' }, ...c])

export default {
  panelTitle: 'Feed numbers',
  code: [
    'on post(author, p):',
    '    store p in the posts DB',
    '    if followers(author) < 100,000:       // normal user: push',
    '        for f in followers(author): feeds[f].prepend(p.id)   // via queue + workers',
    '    // celebrities: no fan-out, pulled at read time',
    'on readFeed(u):',
    '    ids ← feeds[u]                           // newest 500 ids',
    '    ids ← ids + recent posts of celebrities u follows   // pull',
    '    return top 20 of rank(ids)        // recency, closeness, engagement',
  ],
  steps: [
    {
      title: 'What is a feed?',
      tag: 'Requirements',
      body: [
        'Bob opens the app and sees recent posts from the 200 people he follows, best first. Ana, whom he follows, just posted.',
        'The feed must load in well under a second, and new posts should show up within seconds. A post appearing a few seconds late is fine; a slow feed is not.',
      ],
      picture: 'Either a paper boy drops every friend\'s news in your letterbox, or you walk round to each friend\'s notice board yourself.',
      lines: [1, 6],
      scene: scene({ hot: ['bob'], tags: { bob: 'follows 200' }, lists: { buckets: OLD } }),
      panel: [
        { label: 'follows', sub: 'average user', value: 200 },
        { label: 'feed load', sub: 'target', value: '< 300 ms', hot: true },
        { label: 'new post seen', sub: 'target', value: '< 10 s' },
      ],
    },
    {
      title: 'Do the numbers',
      tag: 'Estimate',
      body: [
        '200 million daily users open the feed 10 times a day: 2 billion reads ÷ 86,400 s ≈ **23,000 feed reads/s**.',
        'They write 100 million posts a day: ≈ **1,160 posts/s**. Reads outnumber posts 20 to 1, so we want reads to be cheap even if posting gets more expensive.',
      ],
      lines: [1, 6],
      scene: scene({ hot: ['feed', 'post'], tags: { feed: '23,000 reads/s', post: '1,160 posts/s' }, lists: { buckets: OLD } }),
      panel: [
        { label: 'daily users', sub: '', value: '200 M' },
        { label: 'feed reads', sub: '2 B ÷ 86,400 s', value: '~23,000/s', hot: true },
        { label: 'posts', sub: '100 M ÷ 86,400 s', value: '~1,160/s', hot: true },
      ],
    },
    {
      title: 'Fan-out on read (pull)',
      tag: 'Pull',
      body: [
        'Simplest idea: build the feed when Bob asks. Look up the 200 people he follows, fetch their recent posts, merge and sort.',
        'Posting is cheap, but every read touches 200 timelines: 23,000 × 200 = **4.6 million** lookups/s, and Bob waits for the slowest one.',
      ],
      lines: [6, 7],
      scene: scene({ hot: ['feed', 'pdb'], dim: ['fan', 'feeds', 'ana', 'post'], tags: { pdb: '200 lookups' }, flow: [['bob', 'feed'], ['feed', 'pdb']], packets: [{ id: 'r', from: 'feed', to: 'pdb', t: 0.5 }] }),
      panel: [
        { label: 'per read', sub: 'one per followee', value: '200 lookups', hot: true },
        { label: 'total', sub: '23,000 × 200', value: '4.6 M/s' },
        { label: 'per post', sub: 'store once', value: '1 write' },
      ],
    },
    {
      title: 'Fan-out on write (push)',
      tag: 'Push',
      body: [
        'Flip it: do the work when Ana posts. A **fan-out** worker looks up her followers and prepends `p9` to each follower\'s feed list in the cache.',
        'The work goes through a queue, so Ana\'s post returns at once and the lists fill in over the next second or two.',
      ],
      lines: [1, 2, 3, 4],
      scene: scene({ hot: ['ana', 'fan', 'feeds'], dim: ['feed', 'bob'], tags: { fan: '200 followers' }, flow: [['ana', 'post'], ['post', 'fan'], ['fan', 'feeds']], packets: [{ id: 'w', from: 'fan', to: 'feeds', t: 0.5, label: 'p9' }], lists: { buckets: WITH_P9, hot: [0, 1, 2] } }),
      panel: [
        { label: 'per post', sub: 'one per follower', value: '200 inserts', hot: true },
        { label: 'post returns', sub: 'fan-out is async', value: 'at once' },
      ],
    },
    {
      title: 'Reads become one lookup',
      tag: 'Push',
      body: [
        'Now Bob\'s feed is already built: read his list from the cache, then fetch the 20 posts to show. One lookup instead of 200.',
        'The cost moved to writes: 1,160 posts/s × 200 = **232,000 list inserts/s**. Keeping 500 ids × 8 bytes for 200 M users is 800 GB of cache, about 13 machines with 64 GB each.',
      ],
      lines: [7],
      scene: scene({ hot: ['bob', 'feed', 'feeds'], flow: [['bob', 'feed'], ['feed', 'feeds']], packets: [{ id: 'r', from: 'feed', to: 'feeds', t: 0.5, label: 'bob\'s list' }], lists: { buckets: WITH_P9, hot: [0] } }),
      panel: [
        { label: 'per read', sub: 'own list', value: '1 lookup', hot: true },
        { label: 'inserts', sub: '1,160 × 200', value: '232,000/s' },
        { label: 'cache', sub: '200 M × 500 × 8 B', value: '800 GB' },
      ],
    },
    {
      title: 'The celebrity problem',
      tag: 'Problem',
      body: [
        'A pop star with **50 million followers** posts `s1`. Push means 50 million list inserts for one post.',
        'Even at 1 million inserts/s that one post takes 50 s to fan out and pushes everyone else\'s posts behind it in the queue. Most of those followers will not open the app before the next post anyway.',
      ],
      lines: [3, 4],
      scene: scene({ show: ALL, hot: ['star'], dark: ['fan'], dim: ['feed', 'bob', 'ana'], tags: { star: '50 M followers', fan: 'backlog 50 s' }, flow: [['star', 'post'], ['post', 'fan']], packets: [{ id: 'w', from: 'post', to: 'fan', t: 0.5, label: 's1', tone: 'dark' }], lists: { buckets: WITH_P9 } }),
      panel: [
        { label: 'inserts', sub: 'for one post', value: '50 M', hot: true },
        { label: 'time', sub: '50 M ÷ 1 M/s', value: '50 s' },
        { label: 'normal post', sub: '200 inserts', value: '0.2 ms' },
      ],
    },
    {
      title: 'Hybrid: push + pull',
      tag: 'Hybrid',
      body: [
        'Use both. Accounts under 100,000 followers are **pushed** as before. Celebrity posts are only stored; nobody\'s list gets them.',
        'When Bob reads, the feed service takes his list and adds recent posts from the ~5 celebrities he follows (pulled from a hot, well-cached posts table), then merges. 5 extra lookups instead of 50 M inserts.',
      ],
      lines: [3, 5, 8],
      scene: scene({ show: ALL, hot: ['feed'], dim: ['fan', 'ana'], tags: { star: 'stored only', pdb: '+5 celeb posts' }, flow: [['bob', 'feed'], ['feed', 'feeds'], ['feed', 'pdb'], ['star', 'post'], ['post', 'pdb']], lists: { buckets: [[{ v: 's1', tone: 'blush' }, 'p9', 'p7'], ...WITH_P9.slice(1).map((c) => c.map((x) => (x.v ? x.v : x)))], hot: [0] } }),
      panel: [
        { label: 'push', sub: '< 100,000 followers', value: 'on write', hot: true },
        { label: 'pull', sub: 'celebrities, ~5 per user', value: 'on read', hot: true },
        { label: 'star post', sub: 'inserts saved', value: '50 M' },
      ],
    },
    {
      title: 'Ranking, briefly',
      tag: 'Ranking',
      body: [
        'Newest-first is a start, but most feeds **rank**. Take the ~500 candidate ids, score each one, show the top 20.',
        'Typical signals: how fresh it is, how often Bob interacts with the author, and how much engagement it is getting. Bob chats with Ana a lot, so her `p9` jumps above the star\'s `s1`.',
      ],
      lines: [9],
      scene: scene({ show: ALL, hot: ['feed'], dim: ['fan', 'ana', 'star', 'post'], tags: { feed: 'score 500 → top 20' }, flow: [['feed', 'bob']], lists: { buckets: [[{ v: 'p9', tone: 'accent' }, { v: 's1', tone: 'blush' }, 'p7'], ['p9', 'p8', 'p5'], ['p9', 'p6', 'p3']], hot: [0] } }),
      panel: [
        { label: 'p9', sub: 'fresh + close friend', value: 0.91, hot: true },
        { label: 's1', sub: 'fresh + popular', value: 0.84 },
        { label: 'p7', sub: 'older', value: 0.42 },
      ],
    },
    {
      title: 'The whole design',
      tag: 'Result',
      body: [
        'Posts are stored once. Normal posts are **pushed** into per-user lists in an 800 GB cache (232,000 inserts/s); celebrity posts are pulled at read time. A read is one list lookup + a few celebrity lookups + ranking.',
        'That serves 23,000 feeds/s cheaply, and a 50 M-follower post costs one write instead of 50 M.',
      ],
      lines: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      scene: scene({ show: ALL, mint: ['feeds'], tags: { feed: '23,000/s', fan: '232,000/s', star: 'pulled' }, lists: { buckets: [['p9', 's1', 'p7'], ['p9', 'p8', 'p5'], ['p9', 'p6', 'p3']] } }),
      panel: [
        { label: 'reads', sub: '1 list + ~5 celeb lookups', value: '23,000/s', hot: true },
        { label: 'fan-out', sub: 'normal users only', value: '232,000/s' },
        { label: 'cache', sub: '500 ids per user', value: '800 GB' },
      ],
    },
  ],
}
