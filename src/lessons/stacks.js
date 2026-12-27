// Stacks: push, pop, peek on one small example (push 4, 7, 2, then pop twice).
const st = (items, extra = {}) => ({ type: 'stack', id: 's', title: 'stack', items, ...extra })
const out = (v) => ({ type: 'block', id: 'out', at: [270, 40], v, w: 44, h: 18, tone: 'blush' })
const outTag = (text) => ({ type: 'tag', id: 'outt', at: [292, 40], z: 18, text, tone: 'quiet', dx: 30, dy: -30 })

export default {
  panelTitle: 'Stack',
  code: [
    'push(s, x):',
    '    top ← top + 1',
    '    s[top] ← x',
    'pop(s):',
    '    if top = −1: error "empty"',
    '    x ← s[top]',
    '    top ← top − 1',
    '    return x',
    'peek(s):',
    '    return s[top]',
  ],
  steps: [
    {
      title: 'Last in, first out',
      tag: 'Concept',
      body: [
        'A **stack** only lets you touch one end, called the top. New items go on the top, and the only item you can take off is the one on the top.',
        'So the last thing you put in is the first thing you get back: **LIFO**. We start with an empty stack.',
      ],
      picture: 'A pile of plates in a cafeteria: you add and take plates only at the top.',
      lines: [1, 4],
      scene: [st([]), { type: 'tag', id: 'emp', at: [55, 35], z: 8, text: 'empty', tone: 'quiet', dy: -40 }],
      panel: [
        { label: 'size', sub: 'items stored', value: 0 },
        { label: 'top', sub: 'index of top', value: -1 },
      ],
    },
    {
      title: 'Push 4',
      tag: 'Push',
      body: [
        '**Push** places a value on top. The stack was empty, so 4 becomes both the bottom and the top.',
        'Under the hood it is often just an array plus a `top` index that moves up by one.',
      ],
      lines: [1, 2, 3],
      scene: [st([4])],
      panel: [
        { label: 'size', sub: 'items stored', value: 1 },
        { label: 'top', sub: 'value on top', value: 4, hot: true },
      ],
    },
    {
      title: 'Push 7',
      tag: 'Push',
      body: ['Pushing 7 sets it on top of 4. Nothing below moves, so a push is **O(1)**.'],
      lines: [2, 3],
      scene: [st([4, 7])],
      panel: [
        { label: 'size', sub: 'items stored', value: 2 },
        { label: 'top', sub: 'value on top', value: 7, hot: true },
      ],
    },
    {
      title: 'Push 2',
      tag: 'Push',
      body: ['One more push: 2 lands on top. The stack now holds 4, 7, 2 from bottom to top.'],
      lines: [2, 3],
      scene: [st([4, 7, 2])],
      panel: [
        { label: 'size', sub: 'items stored', value: 3 },
        { label: 'top', sub: 'value on top', value: 2, hot: true },
      ],
    },
    {
      title: 'Peek at the top',
      tag: 'Peek',
      body: [
        '**Peek** reads the top value without removing it. It returns 2, and the stack stays exactly as it was.',
        'Handy when you need to decide something based on the latest item before committing to a pop.',
      ],
      lines: [9, 10],
      scene: [st([4, 7, 2]), { type: 'tag', id: 'pk', at: [0, 0], z: 60, text: 'peek → 2', tone: 'accent', dx: -30, dy: -30 }],
      panel: [
        { label: 'peek', sub: 'read only', value: 2, hot: true },
        { label: 'size', sub: 'unchanged', value: 3 },
      ],
    },
    {
      title: 'Pop returns 2',
      tag: 'Pop',
      body: [
        '**Pop** removes the top item and hands it back. Out comes 2, the last value we pushed.',
        'The `top` index drops by one, so 7 is now on top. Also **O(1)**.',
      ],
      lines: [4, 6, 7, 8],
      scene: [st([4, 7]), out(2), outTag('popped 2')],
      panel: [
        { label: 'x', sub: 'popped value', value: 2, hot: true },
        { label: 'top', sub: 'value on top', value: 7 },
        { label: 'size', sub: 'items stored', value: 2 },
      ],
    },
    {
      title: 'Pop returns 7',
      tag: 'Pop',
      body: [
        'Pop again and we get 7. The values come back in the reverse of the order they went in: 2, then 7.',
        'If we popped once more we would get 4, and a fourth pop would hit the **empty** check.',
      ],
      lines: [5, 6, 7, 8],
      scene: [st([4]), out(7), outTag('popped 7')],
      panel: [
        { label: 'x', sub: 'popped value', value: 7, hot: true },
        { label: 'top', sub: 'value on top', value: 4 },
        { label: 'size', sub: 'items stored', value: 1 },
      ],
    },
    {
      title: 'Everything is O(1)',
      tag: 'Result',
      body: [
        'Push, pop and peek each touch only the top, so all three are **O(1)**. The stack uses O(n) space for n items.',
        'Stacks show up wherever you need to undo the most recent thing first: function calls, undo history, matching brackets.',
      ],
      picture: 'The browser back button is a stack of pages you visited.',
      lines: [1, 4, 9],
      scene: [st([4])],
      panel: [
        { label: 'push', sub: 'time', value: 'O(1)' },
        { label: 'pop', sub: 'time', value: 'O(1)' },
        { label: 'peek', sub: 'time', value: 'O(1)' },
      ],
    },
  ],
}
