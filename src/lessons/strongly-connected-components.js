// Strongly connected components with Kosaraju's two-pass algorithm.
const POS = { A: [0, 60], B: [110, -80], C: [230, 40], D: [350, -30], E: [470, 60], F: [320, 160] }
const EDGES = [['A', 'B'], ['B', 'C'], ['C', 'A'], ['C', 'D'], ['D', 'E'], ['E', 'D'], ['E', 'F']]
const IDS = Object.keys(POS)
const BEND = { DE: 22, ED: 22 }
const FIN = ['F', 'E', 'D', 'C', 'B', 'A'] // finish order of pass 1 (first finished first)
const SCC = { A: 1, B: 1, C: 1, D: 2, E: 2, F: 3 }
const COLOR = { 1: 'dark', 2: 'mint', 3: 'blush' }

// tones/tags/edge tones by key 'AB'; rev: draw every arrow reversed; stack: finish stack bottom → top
const frame = ({ tones = {}, tags = {}, tagTones = {}, et = {}, rev = false, stack = [] }) => [
  {
    type: 'graph', id: 'g', directed: true,
    nodes: IDS.map((id) => ({ id, x: POS[id][0], y: POS[id][1], tone: tones[id], tag: tags[id], tagTone: tagTones[id] })),
    edges: EDGES.map(([a, b]) => {
      const k = a + b
      const [from, to] = rev ? [b, a] : [a, b]
      return { from, to, tone: et[k], bend: BEND[k] }
    }),
  },
  { type: 'stack', id: 's', at: [610, -100], title: 'stack', w: 90, d: 60, items: stack.map((v) => ({ label: v })) },
]

const finTags = (upto) => Object.fromEntries(FIN.slice(0, upto).map((v, i) => [v, `fin ${i + 1}`]))
const sccTones = (n) => Object.fromEntries(IDS.filter((v) => SCC[v] <= n).map((v) => [v, COLOR[SCC[v]]]))
const sccTags = (n) => Object.fromEntries(IDS.filter((v) => SCC[v] <= n).map((v) => [v, `S${SCC[v]}`]))
const sccEdges = (n) => Object.fromEntries(EDGES.filter(([a, b]) => SCC[a] === SCC[b] && SCC[a] <= n).map(([a, b]) => [a + b, 'dark']))

export default {
  panelTitle: 'Kosaraju',
  code: [
    '// pass 1: DFS on G, record finish order',
    'for v in V: if not seen: dfs1(v)   // push v when it finishes',
    '// pass 2: reverse every arrow',
    'R ← G with all edges flipped',
    'while stack not empty:',
    '    v ← stack.pop()',
    '    if v not assigned:',
    '        dfs2(v, new id) on R      // everything reached = one SCC',
  ],
  steps: [
    {
      title: 'Groups that reach each other',
      tag: 'Concept',
      body: [
        'In a directed graph, a **strongly connected component** (SCC) is a largest group of vertices where every one can reach every other by following arrows.',
        'Here A → B → C → A loop together, and D and E point at each other. C → D is a one-way street, so D can never get back to A.',
      ],
      picture: 'Neighbourhoods joined by one-way roads: inside each one you can drive anywhere, but some exits never lead back.',
      lines: [1],
      scene: frame({}),
      panel: [
        { label: 'V, E', sub: 'graph size', value: '6, 7' },
        { label: 'idea', sub: 'two DFS passes', value: 'Kosaraju' },
      ],
    },
    {
      title: 'Pass 1: DFS from A',
      tag: 'Pass 1',
      body: [
        'Run DFS from A, trying arrows in order: A → B → C → D → E → F. (C → A and E → D lead back to vertices already on the path.)',
        'F has nowhere to go, so it **finishes first** and is pushed on the stack.',
      ],
      lines: [1, 2],
      scene: frame({
        tones: { A: 'blush', B: 'blush', C: 'blush', D: 'blush', E: 'blush', F: 'accent' },
        tags: finTags(1), tagTones: { F: 'accent' },
        et: { AB: 'accent', BC: 'accent', CD: 'accent', DE: 'accent', EF: 'accent' },
        stack: ['F'],
      }),
      panel: [
        { label: 'path', sub: 'DFS path', value: 'ABCDEF' },
        { label: 'stack', sub: 'bottom → top', value: 'F', hot: true },
      ],
    },
    {
      title: 'Finish order',
      tag: 'Pass 1',
      body: [
        'Unwinding, each vertex finishes after everything it leads to: F, then E, D, C, B and finally **A**.',
        'A finished last, so it sits on top. The vertex that finishes last always lies in a **source** group: no other group has arrows into it.',
      ],
      lines: [2],
      scene: frame({ tags: finTags(6), tagTones: { A: 'accent' }, tones: { A: 'accent' }, stack: FIN }),
      panel: [
        { label: 'stack', sub: 'bottom → top', value: 'FEDCBA', hot: true },
        { label: 'top', sub: 'finished last', value: 'A' },
      ],
    },
    {
      title: 'Pass 2: flip every arrow',
      tag: 'Reverse',
      body: [
        'Build the **reversed graph**: every arrow points the other way. Now C ← D, so from D you can walk to C, but from A you can no longer reach D.',
        'Flipping arrows does not change the components, since a loop reversed is still a loop. It only cuts off the one-way exits from A\'s group.',
      ],
      lines: [3, 4],
      scene: frame({ rev: true, stack: FIN, et: { CD: 'accent', EF: 'accent' } }),
      panel: [
        { label: 'arrows', sub: 'flipped', value: 7, hot: true },
        { label: 'stack', sub: 'bottom → top', value: 'FEDCBA' },
      ],
    },
    {
      title: 'Pop A: component 1',
      tag: 'Pass 2',
      body: [
        'Pop A and run DFS on the reversed graph. It reaches C and B, and nothing else: the flipped C ← D arrow points the wrong way to leave.',
        'Everything this search touches is one SCC: **{A, B, C}**.',
      ],
      lines: [5, 6, 7, 8],
      scene: frame({ rev: true, stack: FIN.slice(0, 5), tones: { ...sccTones(1), A: 'accent' }, tags: sccTags(1), tagTones: { A: 'accent' }, et: { CA: 'accent', BC: 'accent', AB: 'dark' } }),
      panel: [
        { label: 'popped', sub: 'start of search', value: 'A', hot: true },
        { label: 'S1', sub: 'component', value: 'A B C' },
      ],
    },
    {
      title: 'Skip B and C, pop D',
      tag: 'Pass 2',
      body: [
        'B and C are popped next but already belong to S1, so they are skipped. Then D is popped.',
        'From D the reversed graph leads to E, and the arrow to C goes into a finished group. So **{D, E}** is component 2.',
      ],
      lines: [5, 6, 7, 8],
      scene: frame({ rev: true, stack: FIN.slice(0, 2), tones: { ...sccTones(2), D: 'accent' }, tags: sccTags(2), tagTones: { D: 'accent' }, et: { ...sccEdges(1), ED: 'accent', DE: 'dark', CD: 'dim' } }),
      panel: [
        { label: 'popped', sub: 'start of search', value: 'D', hot: true },
        { label: 'S2', sub: 'component', value: 'D E' },
      ],
    },
    {
      title: 'F stands alone',
      tag: 'Pass 2',
      body: [
        'E is popped and skipped. Last comes F: its only reversed arrow goes to E, which is already taken. F forms component **{F}** by itself.',
      ],
      lines: [5, 6, 7, 8],
      scene: frame({ rev: true, stack: [], tones: { ...sccTones(3), F: 'accent' }, tags: sccTags(3), tagTones: { F: 'accent' }, et: { ...sccEdges(2), EF: 'dim', CD: 'dim' } }),
      panel: [
        { label: 'popped', sub: 'start of search', value: 'F', hot: true },
        { label: 'S3', sub: 'component', value: 'F' },
      ],
    },
    {
      title: 'Three components',
      tag: 'Result',
      body: [
        'With the arrows back to normal: **{A, B, C}**, **{D, E}** and **{F}**. Between groups the arrows only go one way, S1 → S2 → S3, so shrinking each group to a dot leaves a DAG.',
        'Two DFS passes plus one reversal: **O(V + E)** time and O(V + E) space for the reversed graph.',
      ],
      lines: [8],
      scene: frame({ tones: sccTones(3), tags: sccTags(3), et: { ...sccEdges(3), CD: 'ghost', EF: 'ghost' } }),
      panel: [
        { label: 'SCCs', sub: 'found', value: 3, hot: true },
        { label: 'time', sub: 'two passes', value: 'O(V+E)' },
      ],
    },
  ],
}
