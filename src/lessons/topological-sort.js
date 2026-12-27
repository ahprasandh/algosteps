// Topological sort with Kahn's algorithm on a small "getting dressed" DAG.
const POS = { sock: [0, -110], pant: [0, 0], tee: [0, 110], shoe: [170, -70], belt: [170, 50], jack: [330, 140] }
const EDGES = [['sock', 'shoe'], ['pant', 'shoe'], ['pant', 'belt'], ['tee', 'belt'], ['tee', 'jack'], ['belt', 'jack']]
const IDS = ['pant', 'sock', 'tee', 'shoe', 'belt', 'jack']
const out = Object.fromEntries(IDS.map((v) => [v, EDGES.filter(([a]) => a === v).map(([, b]) => b)]))
const indeg0 = Object.fromEntries(IDS.map((v) => [v, EDGES.filter(([, b]) => b === v).length]))

// Run Kahn's algorithm, recording a frame after each vertex is taken from the queue.
const frames = []
{
  const indeg = { ...indeg0 }
  const order = IDS.filter((v) => indeg[v] === 0)
  let head = 0
  frames.push({ cur: null, head, order: [...order], indeg: { ...indeg }, changed: [] })
  while (head < order.length) {
    const u = order[head]
    const changed = []
    for (const w of out[u]) { indeg[w]--; changed.push(w); if (indeg[w] === 0) order.push(w) }
    head++
    frames.push({ cur: u, head, order: [...order], indeg: { ...indeg }, changed })
  }
}

// opts.counts: show in-degree tags, opts.queued: highlight the queue
const frame = (f, { counts = true, queued = true, final = false } = {}) => {
  const done = f.order.slice(0, f.head)
  const waiting = queued ? f.order.slice(f.head) : []
  const nodes = IDS.map((id) => {
    const [x, y] = POS[id]
    let tone, tag, tagTone = 'quiet'
    if (final) tone = 'dark'
    else if (id === f.cur) tone = 'accent'
    else if (done.includes(id)) tone = 'dark'
    else if (waiting.includes(id)) tone = 'blush'
    if (done.includes(id)) { tag = `#${done.indexOf(id) + 1}`; tagTone = id === f.cur && !final ? 'accent' : 'dark' }
    else if (counts) { tag = `in=${f.indeg[id]}`; if (f.changed.includes(id)) tagTone = 'accent' }
    return { id, x, y, tone, tag, tagTone }
  })
  const edges = EDGES.map(([a, b]) => {
    let tone
    if (final) tone = 'dark'
    else if (a === f.cur) tone = 'accent'
    else if (done.includes(a)) tone = 'ghost'
    return { from: a, to: b, tone }
  })
  const cells = Array.from({ length: 6 }, (_, i) => {
    const v = f.order[i]
    if (v === undefined || !queued) return { v: '', tone: 'ghost' }
    if (final) return { v, tone: 'dark' }
    if (v === f.cur) return { v, tone: 'accent' }
    return { v, tone: i < f.head ? 'dark' : 'blush' }
  })
  const range = queued && !final && f.head < f.order.length ? { from: f.head, to: f.order.length - 1, label: 'queue' } : undefined
  return [
    { type: 'graph', id: 'g', directed: true, nodes, edges },
    { type: 'array', id: 'o', at: [-80, 250], title: 'order', cells, range, cell: 40 },
  ]
}

export default {
  panelTitle: "Kahn's algorithm",
  code: [
    'topoSort(G):',
    '    for v in V: indeg[v] ← number of arrows into v',
    '    queue ← every v with indeg[v] = 0',
    '    while queue not empty:',
    '        u ← queue.popFront(), append u to order',
    '        for w in out[u]:',
    '            indeg[w] ← indeg[w] − 1',
    '            if indeg[w] = 0: queue.pushBack(w)',
    '    if |order| < |V|: report a cycle',
  ],
  steps: [
    {
      title: 'Tasks with prerequisites',
      tag: 'Concept',
      body: [
        'Each vertex is a task and an arrow u → v means "u must happen before v". Socks and trousers before shoes, the belt before the jacket.',
        'A **topological order** lists every task so that all arrows point forward. It only exists if the graph has no cycles (a **DAG**).',
      ],
      picture: 'Getting dressed: there are many valid orders, but shoes never go on before socks.',
      lines: [1],
      scene: frame(frames[0], { counts: false, queued: false }),
      panel: [
        { label: 'tasks', sub: 'vertices', value: 6 },
        { label: 'rules', sub: 'arrows', value: 6 },
      ],
    },
    {
      title: 'Count incoming arrows',
      tag: 'Setup',
      body: [
        'For each task, count the arrows pointing into it: its **in-degree**. It is the number of things still blocking that task.',
        'shoe, belt and jack each wait on 2 tasks. pant, sock and tee wait on nothing.',
      ],
      lines: [2],
      scene: frame(frames[0], { queued: false }),
      panel: [
        { label: 'in = 0', sub: 'ready now', value: 3, hot: true },
        { label: 'in = 2', sub: 'blocked', value: 3 },
      ],
    },
    {
      title: 'Queue the ready tasks',
      tag: 'Setup',
      body: [
        'Every task with in-degree 0 can be done right now, so put **pant, sock and tee** in the queue.',
      ],
      lines: [3],
      scene: frame(frames[0]),
      panel: [
        { label: 'queue', sub: 'front → back', value: 'pant sock tee', hot: true },
        { label: 'order', sub: 'output so far', value: '–' },
      ],
    },
    {
      title: 'Do pant',
      tag: 'Step',
      body: [
        'Pop pant and append it to the order. Doing it **removes its arrows**, so shoe drops from 2 to 1 and belt drops from 2 to 1.',
        'Neither reaches 0 yet, so nothing joins the queue.',
      ],
      lines: [5, 6, 7],
      scene: frame(frames[1]),
      panel: [
        { label: 'u', sub: 'popped', value: 'pant', hot: true },
        { label: 'indeg', sub: 'shoe, belt', value: '1, 1' },
      ],
    },
    {
      title: 'Do sock: shoe is ready',
      tag: 'Step',
      body: [
        'Pop sock. Its only arrow goes to shoe, whose count drops from 1 to **0**. Nothing blocks shoe any more, so it joins the back of the queue.',
      ],
      lines: [5, 6, 7, 8],
      scene: frame(frames[2]),
      panel: [
        { label: 'u', sub: 'popped', value: 'sock', hot: true },
        { label: 'queue', sub: 'front → back', value: 'tee shoe' },
      ],
    },
    {
      title: 'Do tee: belt is ready',
      tag: 'Step',
      body: [
        'Pop tee. belt drops from 1 to **0** and is queued. jack drops from 2 to 1: it still waits on belt.',
      ],
      lines: [5, 6, 7, 8],
      scene: frame(frames[3]),
      panel: [
        { label: 'u', sub: 'popped', value: 'tee', hot: true },
        { label: 'queue', sub: 'front → back', value: 'shoe belt' },
      ],
    },
    {
      title: 'Do shoe, then belt',
      tag: 'Step',
      body: [
        'Pop shoe: it has no outgoing arrows, so nothing changes. Pop belt: jack drops from 1 to **0** and is queued.',
      ],
      lines: [5, 6, 7, 8],
      scene: frame(frames[5]),
      panel: [
        { label: 'u', sub: 'popped', value: 'belt', hot: true },
        { label: 'queue', sub: 'front → back', value: 'jack' },
      ],
    },
    {
      title: 'A valid order',
      tag: 'Result',
      body: [
        'Pop jack and the queue is empty. Order: **pant, sock, tee, shoe, belt, jack**, and every arrow points forward in it. All 6 tasks made it out, so there was no cycle.',
        'Each task is queued once and each arrow is removed once: **O(V + E)** time, O(V) space.',
      ],
      lines: [4, 9],
      scene: frame(frames[6], { final: true }),
      panel: [
        { label: 'order', sub: 'length', value: 6, hot: true },
        { label: 'time', sub: 'vertices + arrows', value: 'O(V+E)' },
      ],
    },
  ],
}
