// Not a real lesson (ignored by the app). Exercises every layer type for snapshot checks.
const tree = {
  v: 8, tone: 'accent', tag: 'root', children: [
    { v: 3, children: [{ v: 1 }, { v: 6, tone: 'blush' }] },
    { v: 10, children: [null, { v: 14, tone: 'dark' }] },
  ],
}
export default {
  code: ['a'],
  steps: [
    { title: 'array+stack', tag: 't', body: ['x'], lines: [1], scene: [
      { type: 'array', title: 'queue', cells: [3, 1, 4, 1, 5], hot: [0], pointers: [{ i: 0, label: 'front' }, { i: 4, label: 'back' }], range: { from: 1, to: 3, label: 'window' } },
      { type: 'stack', at: [300, 40], items: ['(', '[', '{'], title: 'stack' },
    ] },
    { title: 'bars+grid', tag: 't', body: ['x'], lines: [1], scene: [
      { type: 'array', bars: true, cells: [5, 2, 8, { v: 3, tone: 'accent' }, 6], index: false },
      { type: 'grid', at: [280, -20], rows: [[0, 1, 1], [1, 2, 3], [1, 3, 6]], hot: [[2, 2]], colLabels: ['a', 'b', 'c'], rowLabels: ['x', 'y', 'z'], marks: [{ r: 2, c: 2, label: 'ans' }] },
    ] },
    { title: 'list', tag: 't', body: ['x'], lines: [1], scene: [
      { type: 'list', title: 'head', nodes: [4, 7, { v: 1, tone: 'accent' }, 9], null: true, pointers: [{ i: 0, label: 'head' }, { i: 2, label: 'slow' }],
        links: [{ from: 0, to: 1 }, { from: 1, to: 2, tone: 'accent' }, { from: 2, to: 3 }, { from: 3, to: null }] },
      { type: 'list', id: 'd', at: [0, 120], double: true, nodes: [2, 5, 8] },
      { type: 'list', id: 'c', at: [0, 230], nodes: [1, 2, 3, 4], links: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 1 }] },
    ] },
    { title: 'graph', tag: 't', body: ['x'], lines: [1], scene: [
      { type: 'graph', directed: true, nodes: [
        { id: 'A', x: 0, y: 0, tone: 'accent', tag: 'd=0' }, { id: 'B', x: 140, y: -40, tone: 'blush' }, { id: 'C', x: 120, y: 90, tone: 'dark' }, { id: 'D', x: 260, y: 30 },
      ], edges: [{ from: 'A', to: 'B', w: 4, tone: 'accent' }, { from: 'A', to: 'C', w: 2 }, { from: 'B', to: 'D', w: 5 }, { from: 'C', to: 'D', w: 8, tone: 'dim' }] },
    ] },
    { title: 'tree+buckets', tag: 't', body: ['x'], lines: [1], scene: [
      { type: 'tree', root: tree },
      { type: 'buckets', at: [260, 0], buckets: [['cat'], [], ['dog', { v: 'owl', tone: 'accent' }], ['ant']], hot: [2] },
    ] },
  ],
}
