// Solving a maze with depth-first search and backtracking.
// 1 = wall. Start top-left, goal bottom-right. Directions tried in order: right, down, left, up.
const M = [
  [0, 0, 0, 0, 0, 1],
  [1, 1, 0, 1, 0, 1],
  [0, 0, 0, 1, 0, 1],
  [0, 1, 1, 1, 1, 1],
  [0, 0, 0, 1, 0, 0],
  [1, 1, 0, 0, 0, 0],
]
const R = M.length, C = M[0].length
const GOAL = '5,5'
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]

// Run DFS once and record a frame after every move forward or back.
const frames = []
{
  const stack = ['0,0'], seen = new Set(['0,0']), dead = new Set()
  const snap = () => frames.push({ stack: [...stack], dead: new Set(dead) })
  snap()
  while (stack.length && stack[stack.length - 1] !== GOAL) {
    const [r, c] = stack[stack.length - 1].split(',').map(Number)
    const next = DIRS.map(([dr, dc]) => [r + dr, c + dc]).find(
      ([nr, nc]) => nr >= 0 && nc >= 0 && nr < R && nc < C && !M[nr][nc] && !seen.has(`${nr},${nc}`),
    )
    if (next) { const k = next.join(','); seen.add(k); stack.push(k) } else dead.add(stack.pop())
    snap()
  }
}
// first frame whose current cell is `key` (optionally the n-th time)
const at = (key) => frames.findIndex((f) => f.stack[f.stack.length - 1] === key)
const atBack = (key) => frames.findIndex((f, i) => i > 0 && f.stack[f.stack.length - 1] === key && f.stack.length < frames[i - 1].stack.length)

function maze(fi, { done = false, mark = null } = {}) {
  const f = frames[fi]
  const cur = f.stack[f.stack.length - 1]
  const onStack = new Set(f.stack)
  const rows = M.map((row, r) => row.map((w, c) => {
    const k = `${r},${c}`
    const v = k === '0,0' ? 'S' : k === GOAL ? 'G' : ''
    if (w) return { v: '', tone: 'dark', h: 14 }
    if (done && onStack.has(k)) return { v, tone: 'mint' }
    if (k === cur) return { v, tone: 'accent', h: 12 }
    if (onStack.has(k)) return { v, tone: 'blush' }
    if (f.dead.has(k)) return { v, tone: 'dim' }
    return { v }
  }))
  const [mr, mc] = (mark?.at || cur).split(',').map(Number)
  return [{
    type: 'grid', id: 'm', cell: 40, gap: 3, rows,
    marks: mark ? [{ r: mr, c: mc, label: mark.label, tone: mark.tone || 'accent' }] : [],
  }]
}
const panel = (fi, extra = []) => [
  { label: 'path', sub: 'cells on the stack', value: frames[fi].stack.length, hot: true },
  { label: 'dead', sub: 'cells given up', value: frames[fi].dead.size },
  ...extra,
]

const fTop = at('0,4'), fDead = at('2,4'), fBack = atBack('0,2'), fLeft = at('2,0'), fDown = at('5,2'), fGoal = at(GOAL)

export default {
  panelTitle: 'Search',
  code: [
    'solve(cell):',
    '    if cell = goal: return true',
    '    mark cell visited, push it on path',
    '    for dir in [right, down, left, up]:',
    '        next ← cell + dir',
    '        if next is open and not visited:',
    '            if solve(next): return true',
    '    pop cell from path              // dead end, back up',
    '    return false',
  ],
  steps: [
    {
      title: 'Find a way through',
      tag: 'Concept',
      body: [
        'A 6×6 maze: dark blocks are walls. We start at **S** (top corner) and want to reach **G** (bottom corner).',
        'Depth-first search walks as far as it can, and when it gets stuck it backs up to the last place that had another option.',
      ],
      picture: 'Exploring a cave with one hand on the wall and a string to follow back.',
      lines: [1],
      scene: maze(0, { mark: { at: '0,0', label: 'start', tone: 'dark' } }),
      panel: panel(0),
    },
    {
      title: 'Go as far as possible',
      tag: 'Explore',
      body: [
        'At every cell we try the directions in a fixed order: right, down, left, up. The first open, unvisited one wins.',
        'Right is open four times in a row, so the search runs along the top edge. Pink cells are the **current path**.',
      ],
      lines: [3, 4, 5, 6, 7],
      scene: maze(fTop),
      panel: panel(fTop),
    },
    {
      title: 'A dead end',
      tag: 'Stuck',
      body: [
        'Right is a wall, so it turns down twice. At this cell every neighbour is a wall or already visited.',
        'This is a **dead end**: the call returns false.',
      ],
      lines: [8, 9],
      scene: maze(fDead, { mark: { label: 'dead end' } }),
      panel: panel(fDead),
    },
    {
      title: 'Back up',
      tag: 'Backtrack',
      body: [
        '**Backtrack**: pop cells off the path until one still has an untried direction. Four cells are popped and greyed out.',
        'The third cell along the top can still go down, so the search resumes there.',
      ],
      lines: [8, 9, 7],
      scene: maze(fBack),
      panel: panel(fBack),
    },
    {
      title: 'Try the other branch',
      tag: 'Explore',
      body: ['Going down two cells, right is a wall, so it heads left across row 2 to the left edge. Every step pushes a new cell onto the path.'],
      lines: [4, 5, 6, 7],
      scene: maze(fLeft),
      panel: panel(fLeft),
    },
    {
      title: 'Down and around',
      tag: 'Explore',
      body: ['From the left edge it goes down to row 4 and then right until a wall blocks it. Down is open there, so it drops into the bottom row.'],
      lines: [4, 5, 6, 7],
      scene: maze(fDown),
      panel: panel(fDown),
    },
    {
      title: 'Goal reached',
      tag: 'Result',
      body: [
        'Three steps right along the bottom row reach **G**. The cells still on the stack are the route: 15 cells, 14 moves.',
        'Each open cell is visited at most once, so DFS takes **O(rows × cols)** time. The route it finds works, but it is not guaranteed to be the shortest; BFS gives that.',
      ],
      lines: [2],
      scene: maze(fGoal, { done: true, mark: { at: GOAL, label: 'goal', tone: 'dark' } }),
      panel: panel(fGoal, [{ label: 'moves', sub: 'from S to G', value: frames[fGoal].stack.length - 1 }]),
    },
  ],
}
