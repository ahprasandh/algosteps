import { markRaw } from 'vue'
import Scene from '../scenes/MemoryScene.vue'

// Build the 8-cell memory strip for a step. `set` maps cell index → { v, name }.
const cells = (set = {}) => Array.from({ length: 8 }, (_, i) => ({ v: '', name: '', ...(set[i] || {}) }))

export default {
  scene: markRaw(Scene),
  code: [
    'x ← 42',
    'y ← 7',
    'p ← address_of(x)',
    'print(*p)        // 42',
    '*p ← 99          // x is now 99',
    'p ← null',
  ],
  panelTitle: () => 'Variables',
  panel: (s) => {
    const rows = []
    s.cells.forEach((c, i) => {
      if (c.name) rows.push({ label: c.name, sub: `@ ${200 + i}`, value: c.v, hot: s.hot.includes(i) })
    })
    if (s.ptr) rows.push({ label: '*p', sub: `follows ${200 + s.ptr.to}`, value: s.cells[s.ptr.to].v, hot: s.deref })
    if (!rows.length) rows.push({ label: '—', sub: 'nothing stored yet', value: 0 })
    return rows
  },
  steps: [
    {
      title: 'Memory is a row of boxes',
      tag: 'Concept',
      body: [
        'Picture RAM as one long row of small boxes. Each box holds a single value, and each has a number called its **address**.',
        'The stage shows eight boxes, 200 to 207. A real machine has billions of them.',
      ],
      picture: 'Lockers along a school corridor, each with a number painted on the door.',
      lines: [],
      state: { cells: cells(), hot: [], ptr: null },
    },
    {
      title: 'A variable names a box',
      tag: 'Variable',
      body: [
        '`x ← 42` finds a free box (202), writes 42 into it, and lets your code refer to that box as **x**.',
      ],
      lines: [1],
      state: { cells: cells({ 2: { v: 42, name: 'x' } }), hot: [2], ptr: null },
    },
    {
      title: 'Names are for people',
      tag: 'Variable',
      body: [
        '`y ← 7` claims another box, 204.',
        'The names x and y only exist in your source code. The machine itself works purely with addresses.',
      ],
      lines: [2],
      state: { cells: cells({ 2: { v: 42, name: 'x' }, 4: { v: 7, name: 'y' } }), hot: [4], ptr: null },
    },
    {
      title: 'A pointer stores an address',
      tag: 'Pointer',
      body: [
        '`p ← address_of(x)` puts **202** into p’s box. p does not contain 42. It contains the place where 42 lives.',
      ],
      picture: 'A sticky note that says "locker 202", rather than the thing inside the locker.',
      lines: [3],
      state: {
        cells: cells({ 2: { v: 42, name: 'x' }, 4: { v: 7, name: 'y' }, 6: { v: 202, name: 'p' } }),
        hot: [6], ptr: { from: 6, to: 2 },
      },
    },
    {
      title: 'Following the pointer',
      tag: 'Dereference',
      body: [
        'Reading `*p` takes two hops: open p, find 202, then go to box 202 and read what is inside.',
        'That extra hop is called **dereferencing**.',
      ],
      lines: [4],
      state: {
        cells: cells({ 2: { v: 42, name: 'x' }, 4: { v: 7, name: 'y' }, 6: { v: 202, name: 'p' } }),
        hot: [2], ptr: { from: 6, to: 2 }, deref: true,
      },
    },
    {
      title: 'Writing through a pointer',
      tag: 'Dereference',
      body: [
        '`*p ← 99` changes box 202. The code never mentioned x, yet x is now **99**.',
        'This is how a function can change data it was handed: it receives an address, not a copy.',
      ],
      lines: [5],
      state: {
        cells: cells({ 2: { v: 99, name: 'x' }, 4: { v: 7, name: 'y' }, 6: { v: 202, name: 'p' } }),
        hot: [2], ptr: { from: 6, to: 2 }, deref: true,
      },
    },
    {
      title: 'Pointing at nothing',
      tag: 'Null',
      body: [
        '`p ← null` means "no address at all". Following a null pointer is an error, so careful code checks before it dereferences.',
      ],
      lines: [6],
      state: {
        cells: cells({ 2: { v: 99, name: 'x' }, 4: { v: 7, name: 'y' }, 6: { v: 'null', name: 'p' } }),
        hot: [6], ptr: null,
      },
    },
  ],
}
