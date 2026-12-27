// Scene engine: turns a list of declarative layers into drawable primitives.
// Pure JS (no Vue) so it can be validated in Node: see scripts/validate.mjs.
//
// Coordinates: `at: [X, Y]` and graph node `x / y` are *plan* coordinates. They map so that X is
// roughly screen-right and Y roughly screen-down, while every block still sits on the iso floor.
import { iso, COS } from '../../lib/iso.js'

export const plan = (X = 0, Y = 0) => {
  const u = X / (2 * COS)
  return [Y + u, Y - u]
}

const norm = (c) => (c !== null && typeof c === 'object' ? c : { v: c })
const txt = (v) => (v === null || v === undefined ? '' : String(v))
const TONES = new Set(['stone', 'accent', 'blush', 'dark', 'ghost', 'dim', 'mint'])
const tone = (t, fallback = 'stone') => (TONES.has(t) ? t : fallback)

function box(m, b) {
  m.boxes.push({ hatch: false, ...b, text: txt(b.text), tone: tone(b.tone), small: txt(b.text).length > Math.max(3, Math.floor(Math.min(b.w, b.d) / 9)) })
}
function floorText(m, key, x, y, z, text, cls = 'idx', anchor = 'middle', late = false) {
  const [sx, sy] = iso(x, y, z)
  m[late ? 'late' : 'floor'].push({ key, x: sx, y: sy + 4, text: txt(text), cls, anchor })
}
function tag(m, key, at, text, t = 'dark', dx = 0, dy = -34) {
  m.tags.push({ key, at, text: txt(text), tone: ['dark', 'accent', 'quiet'].includes(t) ? t : 'dark', dx, dy })
}
// Straight or curved connector between two world points, trimmed so it stops at the block edges.
function connector(m, key, A, B, { cls = '', arrow = true, trimA = 0, trimB = 0, bend = 0, where = 'over', offset = 0 } = {}) {
  let [ax, ay] = iso(...A)
  let [bx, by] = iso(...B)
  const len = Math.hypot(bx - ax, by - ay) || 1
  const ux = (bx - ax) / len, uy = (by - ay) / len
  if (offset) { ax += -uy * offset; ay += ux * offset; bx += -uy * offset; by += ux * offset }
  ax += ux * trimA; ay += uy * trimA
  bx -= ux * trimB; by -= uy * trimB
  let d, pts
  if (bend) {
    const mx = (ax + bx) / 2 - uy * bend, my = (ay + by) / 2 + ux * bend
    d = `M${ax.toFixed(1)} ${ay.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`
    pts = [[ax, ay], [mx, my], [bx, by]]
  } else {
    d = `M${ax.toFixed(1)} ${ay.toFixed(1)} L${bx.toFixed(1)} ${by.toFixed(1)}`
    pts = [[ax, ay], [bx, by]]
  }
  m[where].push({ key, d, pts, cls, arrow })
}
function pointerTags(m, id, list, place) {
  const count = {}
  ;(list || []).forEach((p) => {
    const k = String(p.i)
    count[k] = (count[k] ?? -1) + 1
    const at = place(p.i)
    if (at) tag(m, `${id}:p:${p.label}`, at, p.label, p.tone || 'dark', 0, -(28 + count[k] * 25))
  })
}

// ── array: a row of cells. Also used for queues, bit strings, DP rows, bars for sorting.
function array(L, id, m) {
  const c = L.cell ?? 34, g = L.gap ?? 6, h = L.h ?? 12, B = L.base === false ? 0 : 6
  const [ox, oy] = plan(...(L.at || [0, 0]))
  const cells = (L.cells || []).map(norm)
  const n = cells.length
  const hot = new Set(L.hot || [])
  const r = L.range
  const xs = (i) => ox + i * (c + g)
  const tops = []
  if (B && n) box(m, { key: `${id}:base`, x: ox - 6, y: oy - 6, z: 0, w: n * (c + g) - g + 12, d: c + 12, h: B, tone: L.baseTone || 'stone' })
  cells.forEach((cell, i) => {
    const inR = r && i >= r.from && i <= r.to
    const t = cell.tone || L.tones?.[i] || (hot.has(i) ? 'accent' : inR ? r.tone || 'blush' : L.tone || 'stone')
    const hh = L.bars ? 4 + Math.max(0, Number(cell.v) || 0) * (L.barScale ?? 5) : cell.h ?? h
    const z = B + (cell.lift ?? 0)
    tops[i] = z + hh
    box(m, { key: `${id}:${i}`, x: xs(i), y: oy, z, w: c, d: c, h: hh, tone: t, hatch: cell.hatch ?? (t === 'accent' && !L.noHatch), text: cell.v })
    if (L.index !== false) {
      const lab = L.labels ? L.labels[i] : (L.start ?? 0) + i
      if (lab !== undefined && lab !== null && lab !== '')
        floorText(m, `${id}:i${i}`, xs(i) + c / 2, oy + c + 18, 0, lab, hot.has(i) ? 'idx on' : 'idx')
    }
  })
  if (L.title) floorText(m, `${id}:title`, ox - 26, oy + c / 2, 0, L.title, 'ftitle', 'end')
  if (r && r.label && n) {
    const y = oy + c + (L.index === false ? 12 : 40)
    connector(m, `${id}:range`, [xs(r.from), y, 0], [xs(r.to) + c, y, 0], { cls: 'bracket', arrow: false, where: 'under' })
    floorText(m, `${id}:rangel`, (xs(r.from) + xs(r.to) + c) / 2, y + 22, 0, r.label, 'blabel')
  }
  pointerTags(m, id, L.pointers, (i) => [xs(i), oy, tops[i] ?? B + h])
}

// ── grid: rows × cols of cells. DP tables, matrices, mazes, boards.
function grid(L, id, m) {
  const c = L.cell ?? 30, g = L.gap ?? 4, h = L.h ?? 8, B = L.base === false ? 0 : 5
  const [ox, oy] = plan(...(L.at || [0, 0]))
  const rows = L.rows || []
  const R = rows.length, C = Math.max(0, ...rows.map((r) => r.length))
  const hot = new Set((L.hot || []).map(([r, k]) => `${r},${k}`))
  const X = (k) => ox + k * (c + g), Y = (r) => oy + r * (c + g)
  if (B && R && C) box(m, { key: `${id}:base`, x: ox - 5, y: oy - 5, z: 0, w: C * (c + g) - g + 10, d: R * (c + g) - g + 10, h: B })
  rows.forEach((row, r) =>
    row.forEach((raw, k) => {
      const cell = norm(raw)
      if (cell.skip) return
      const t = cell.tone || L.tones?.[`${r},${k}`] || (hot.has(`${r},${k}`) ? 'accent' : 'stone')
      box(m, { key: `${id}:${r},${k}`, x: X(k), y: Y(r), z: B + (cell.lift ?? 0), w: c, d: c, h: cell.h ?? h, tone: t, hatch: t === 'accent' && !L.noHatch, text: cell.v })
    }),
  )
  ;(L.colLabels || []).forEach((t, k) => floorText(m, `${id}:cl${k}`, X(k) + c / 2, oy - 16, 0, t, 'idx', 'middle', true))
  ;(L.rowLabels || []).forEach((t, r) => floorText(m, `${id}:rl${r}`, ox - 16, Y(r) + c / 2, 0, t, 'idx', 'end', true))
  if (L.title) floorText(m, `${id}:title`, ox - 20, oy - 20, 0, L.title, 'ftitle', 'end')
  const count = {}
  ;(L.marks || []).forEach((p) => {
    const k = `${p.r},${p.c}`
    count[k] = (count[k] ?? -1) + 1
    tag(m, `${id}:m:${p.label}`, [X(p.c), Y(p.r), B + h], p.label, p.tone || 'dark', 0, -(32 + count[k] * 25))
  })
}

// ── stack: plates piled up, bottom first. The top plate is highlighted unless topHot: false.
function stack(L, id, m) {
  const w = L.w ?? 110, d = L.d ?? 70, h = L.h ?? 14, gap = L.gap ?? 22
  const [ox, oy] = plan(...(L.at || [0, 0]))
  const items = (L.items || []).map(norm)
  const top = items.length - 1
  box(m, { key: `${id}:base`, x: ox - 12, y: oy - 12, z: 0, w: w + 24, d: d + 24, h: 8, tone: 'blush', hatch: true })
  items.forEach((it, i) => {
    const z = 8 + i * gap
    const isTop = i === top && L.topHot !== false
    box(m, { key: `${id}:${i}`, x: ox, y: oy, z, w, d, h, tone: it.tone || (isTop ? 'accent' : 'stone') })
    tag(m, `${id}:t${i}`, [ox + w, oy + d / 2, z + h / 2], it.label ?? it.v, it.tagTone || (isTop ? 'accent' : 'dark'), 44, 0)
  })
  if (!items.length) floorText(m, `${id}:empty`, ox + w / 2, oy + d / 2, 8, 'empty', 'idx')
  if (L.title) floorText(m, `${id}:title`, ox + w / 2 + 12, oy + d + 34, 0, L.title, 'ftitle')
}

// ── list: linked-list nodes joined by arrows. links default to i → i+1.
function list(L, id, m) {
  const w = L.w ?? 40, h = L.h ?? 14, gap = L.gap ?? 40, rowGap = L.rowGap ?? 80
  const [ox, oy] = plan(...(L.at || [0, 0]))
  const nodes = (L.nodes || []).map(norm)
  const hot = new Set(L.hot || [])
  const P = nodes.map((nd, i) => [ox + (nd.pos ?? i) * (w + gap), oy + (nd.row ?? 0) * rowGap])
  const top = (i) => [P[i][0] + w / 2, P[i][1] + w / 2, h]
  nodes.forEach((nd, i) => {
    if (nd.hidden) return
    const t = nd.tone || (hot.has(i) ? 'accent' : 'stone')
    box(m, { key: `${id}:${nd.id ?? i}`, x: P[i][0], y: P[i][1], z: nd.lift ?? 0, w, d: w, h, tone: t, hatch: t === 'accent', text: nd.v })
  })
  const links = L.links || nodes.slice(0, -1).map((_, i) => ({ from: i, to: i + 1 }))
  const trim = w * 0.75
  links.forEach((lk, k) => {
    if (!P[lk.from]) return
    const A = top(lk.from)
    const B = lk.to === null || lk.to === undefined ? [A[0] + w + gap * 0.6, A[1], h] : top(lk.to)
    const fa = P[lk.from], fb = lk.to == null ? null : P[lk.to]
    const adjacent = fb && fb[1] === fa[1] && Math.abs(fb[0] - fa[0] - (w + gap)) < 1
    const backAdj = fb && fb[1] === fa[1] && Math.abs(fa[0] - fb[0] - (w + gap)) < 1
    const bend = lk.bend ?? (fb && !adjacent && !backAdj && fb[1] === fa[1] ? 46 : 0)
    connector(m, `${id}:l${lk.from}-${lk.to}`, A, B, {
      cls: 'link ' + (lk.tone || ''), trimA: trim, trimB: lk.to == null ? 4 : trim, bend,
      offset: L.double ? (backAdj ? 5 : -5) : 0,
    })
    if (lk.to == null) {
      const [sx, sy] = iso(...B)
      m.chips.push({ key: `${id}:null${k}`, x: sx + 16, y: sy, text: 'null', cls: 'nullchip' })
    }
  })
  if (L.double) {
    links.forEach((lk) => {
      if (lk.to == null || !P[lk.to]) return
      connector(m, `${id}:b${lk.to}-${lk.from}`, top(lk.to), top(lk.from), { cls: 'link back', trimA: trim, trimB: trim, offset: -5 })
    })
  }
  if (L.title) floorText(m, `${id}:title`, ox - 18, oy + w / 2, 0, L.title, 'ftitle', 'end')
  pointerTags(m, id, L.pointers, (i) => (P[i] ? [P[i][0], P[i][1], h + (nodes[i].lift ?? 0)] : null))
}

// ── graph: nodes on the floor at plan positions, joined by edges (optionally directed / weighted).
function graph(L, id, m) {
  const s = L.size ?? 30, h = L.h ?? 16
  const [ax, ay] = L.at || [0, 0]
  const pos = {}
  const sizes = {}
  ;(L.nodes || []).forEach((n) => { sizes[n.id] = n.size ?? s })
  const sizeOf = (nid) => sizes[nid] ?? s
  ;(L.nodes || []).forEach((n) => {
    const [wx, wy] = plan(ax + n.x, ay + n.y)
    pos[n.id] = [wx, wy]
  })
  ;(L.edges || []).forEach((e) => {
    const A = pos[e.from], B = pos[e.to]
    if (!A || !B) return
    const directed = e.directed ?? L.directed
    const sb = sizeOf(e.to)
    connector(m, `${id}:e:${e.from}-${e.to}`, [A[0], A[1], 0], [B[0], B[1], 0], {
      cls: 'edge ' + (e.tone || '') + (e.flow ? ' flow' : '') + (e.flow === 'back' ? ' rev' : ''), arrow: !!directed, trimA: 0,
      trimB: directed ? sb * 0.95 : 0, bend: e.bend || 0, where: 'under',
    })
    if (e.w !== undefined && e.w !== null) {
      const [sx1, sy1] = iso(A[0], A[1], 0), [sx2, sy2] = iso(B[0], B[1], 0)
      const ex = (sx2 - sx1), ey = (sy2 - sy1), el = Math.hypot(ex, ey) || 1
      const bend = (e.bend || 0) / 2
      m.chips.push({ key: `${id}:w:${e.from}-${e.to}`, x: (sx1 + sx2) / 2 - (ey / el) * bend, y: (sy1 + sy2) / 2 + (ex / el) * bend, text: txt(e.w), cls: 'wchip ' + (e.tone || '') })
    }
  })
  ;(L.nodes || []).forEach((n) => {
    const [wx, wy] = pos[n.id]
    const t = n.tone || 'stone'
    const ns = sizeOf(n.id)
    box(m, { key: `${id}:n:${n.id}`, x: wx - ns / 2, y: wy - ns / 2, z: 0, w: ns, d: ns, h: n.h ?? h, tone: t, hatch: t === 'accent', text: n.label ?? n.id })
    if (n.tag !== undefined && n.tag !== null && n.tag !== '') tag(m, `${id}:t:${n.id}`, [wx - ns / 2, wy - ns / 2, n.h ?? h], n.tag, n.tagTone || 'dark', 0, -26)
  })
  // packets: small blocks travelling along an edge. t = 0 at `from`, 1 at `to`. Keep `id` stable to glide.
  ;(L.packets || []).forEach((p, k) => {
    const A = pos[p.from], B = pos[p.to]
    if (!A || !B) return
    const t = p.t ?? 0.5, ps = p.size ?? 12
    const cx = A[0] + (B[0] - A[0]) * t, cy = A[1] + (B[1] - A[1]) * t
    const pt = p.tone || 'accent'
    box(m, { key: `${id}:pk:${p.id ?? k}`, x: cx - ps / 2, y: cy - ps / 2, z: p.z ?? 0, w: ps, d: ps, h: ps * 0.7, tone: pt, hatch: false, text: '' })
    if (p.label) tag(m, `${id}:pkt:${p.id ?? k}`, [cx - ps / 2, cy - ps / 2, ps * 0.7], p.label, p.labelTone || (pt === 'accent' ? 'accent' : 'dark'), 0, -22)
  })
  if (L.title) {
    const [wx, wy] = plan(ax + (L.titleAt?.[0] ?? 0), ay + (L.titleAt?.[1] ?? -40))
    floorText(m, `${id}:title`, wx, wy, 0, L.title, 'ftitle')
  }
}

// ── tree: nested { v, tone, tag, children: [left, right] } laid out top-down, then drawn as a graph.
function tree(L, id, m) {
  const dx = L.dx ?? 56, dy = L.dy ?? 62
  const nodes = [], edges = []
  let slot = 0
  const nary = !!L.nary
  const walk = (node, depth, path) => {
    if (!node) return null
    const kids = node.children || []
    const key = node.id ?? path
    let x
    if (!nary && kids.length <= 2) {
      // binary: in-order placement keeps BST order left→right
      const l = walk(kids[0], depth + 1, path + 'l')
      x = slot++
      const r = walk(kids[1], depth + 1, path + 'r')
      ;[l, r].forEach((ch) => ch && edges.push({ from: key, to: ch, tone: ch.edgeTone }))
    } else {
      const xs = kids.map((k, i) => walk(k, depth + 1, path + i)).filter(Boolean)
      if (!xs.length) x = slot++
      else x = xs.reduce((a, ch) => a + nodes.find((n) => n.id === ch.id).ix, 0) / xs.length
      xs.forEach((ch) => edges.push({ from: key, to: ch, tone: ch.edgeTone }))
    }
    nodes.push({ id: key, ix: x, depth, label: node.label ?? node.v, tone: node.tone, tag: node.tag, tagTone: node.tagTone })
    return { id: key, edgeTone: node.edgeTone }
  }
  walk(L.root, 0, 'r')
  const span = Math.max(0, ...nodes.map((n) => n.ix))
  graph({
    ...L,
    nodes: nodes.map((n) => ({ ...n, x: (n.ix - span / 2) * dx, y: n.depth * dy })),
    edges: edges.map((e) => ({ from: e.from, to: e.to.id, tone: e.tone || e.to.edgeTone })),
  }, id, m)
}

// ── buckets: hash-table slots along a row, with chains running toward the viewer.
function buckets(L, id, m) {
  const c = L.cell ?? 40, g = L.gap ?? 10, h = L.h ?? 10, ci = c - 10, step = L.chainGap ?? 48
  const [ox, oy] = plan(...(L.at || [0, 0]))
  const bs = L.buckets || []
  const hot = new Set(L.hot || [])
  if (bs.length) box(m, { key: `${id}:base`, x: ox - 6, y: oy - 6, z: 0, w: bs.length * (c + g) - g + 12, d: c + 12, h: 6 })
  bs.forEach((chain, i) => {
    const x = ox + i * (c + g)
    const t = L.tones?.[i] || (hot.has(i) ? 'accent' : 'stone')
    box(m, { key: `${id}:b${i}`, x, y: oy, z: 6, w: c, d: c, h, tone: t, hatch: t === 'accent', text: L.slotText?.[i] ?? '' })
    floorText(m, `${id}:i${i}`, x + c / 2, oy - 16, 0, L.labels ? L.labels[i] : i, hot.has(i) ? 'idx on' : 'idx', 'middle', true)
    let prev = [x + c / 2, oy + c / 2, 0]
    ;(chain || []).map(norm).forEach((it, j) => {
      const yy = oy + c + 14 + j * step
      const cur = [x + 5 + ci / 2, yy + ci / 2, 0]
      connector(m, `${id}:c${i}-${j}`, prev, cur, { cls: 'edge', arrow: false, where: 'under' })
      box(m, { key: `${id}:b${i}:${j}`, x: x + 5, y: yy, z: 0, w: ci, d: ci, h: 12, tone: it.tone || 'stone', hatch: it.tone === 'accent', text: it.v })
      prev = cur
    })
  })
  if (L.title) floorText(m, `${id}:title`, ox - 18, oy + c / 2, 0, L.title, 'ftitle', 'end')
}

// ── free-floating helpers
function tagLayer(L, id, m) {
  const [wx, wy] = plan(...(L.at || [0, 0]))
  tag(m, `${id}`, [wx, wy, L.z ?? 0], L.text, L.tone || 'dark', L.dx ?? 0, L.dy ?? -34)
}
function textLayer(L, id, m) {
  const [wx, wy] = plan(...(L.at || [0, 0]))
  floorText(m, id, wx, wy, L.z ?? 0, L.text, L.cls || 'ftitle', L.anchor || 'middle')
}
function blockLayer(L, id, m) {
  // a single free block: { type: 'block', at, w, d, h, z, tone, v }
  const [wx, wy] = plan(...(L.at || [0, 0]))
  const w = L.w ?? 34, d = L.d ?? w
  box(m, { key: id, x: wx - w / 2, y: wy - d / 2, z: L.z ?? 0, w, d, h: L.h ?? 20, tone: L.tone || 'stone', hatch: L.tone === 'accent', text: L.v })
}

export const BUILDERS = { array, grid, stack, list, graph, tree, buckets, tag: tagLayer, text: textLayer, block: blockLayer }

export function buildScene(layers = []) {
  const m = { under: [], floor: [], boxes: [], late: [], over: [], chips: [], tags: [] }
  layers.forEach((L, li) => {
    const fn = BUILDERS[L?.type]
    if (!fn) throw new Error(`Unknown layer type "${L?.type}"`)
    fn(L, L.id ?? `L${li}`, m)
  })
  return m
}

export function bounds(models) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  const add = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  for (const m of models) {
    for (const b of m.boxes)
      for (const [a, c, e] of [[0, 0, 0], [b.w, 0, 0], [0, b.d, 0], [b.w, b.d, 0], [0, 0, b.h], [b.w, 0, b.h], [0, b.d, b.h]])
        add(...iso(b.x + a, b.y + c, b.z + e))
    for (const t of [...m.floor, ...m.late]) {
      const w = t.text.length * 6.5
      const left = t.anchor === 'end' ? t.x - w : t.anchor === 'start' ? t.x : t.x - w / 2
      add(left, t.y - 10); add(left + w, t.y + 4)
    }
    for (const l of [...m.under, ...m.over]) for (const p of l.pts) add(...p)
    for (const c of m.chips) { const w = c.text.length * 6.5 + 12; add(c.x - w / 2, c.y - 10); add(c.x + w / 2, c.y + 10) }
    for (const t of m.tags) {
      const [px, py] = iso(...t.at)
      const w = t.text.length * 6.6 + 18
      const tx = px + t.dx, ty = py + t.dy
      const left = t.dx > 0 ? tx : t.dx < 0 ? tx - w : tx - w / 2
      add(left, ty - 11); add(left + w, ty + 11); add(px, py)
    }
  }
  if (!isFinite(x0)) return [-200, -150, 400, 300]
  return [x0, y0, x1 - x0, y1 - y0]
}
