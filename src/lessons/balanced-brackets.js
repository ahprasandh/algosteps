// Balanced brackets: scan "{[()]}" left to right with a stack of open brackets.
const chars = ['{', '[', '(', ')', ']', '}']
const str = (extra = {}) => ({ type: 'array', id: 'str', title: 'text', cells: chars, ...extra })
const st = (items) => ({ type: 'stack', id: 's', at: [300, 60], title: 'stack', w: 90, d: 60, items })
const scan = (i, extra = {}) => str({
  hot: [i],
  pointers: [{ i, label: 'i', tone: 'accent' }],
  ...(i > 0 ? { range: { from: 0, to: i - 1, label: 'scanned' } } : {}),
  ...extra,
})
const note = (text, tone = 'quiet') => ({ type: 'tag', id: 'note', at: [345, 90], z: 70, text, tone, dx: 0, dy: -40 })

export default {
  panelTitle: 'Scan',
  code: [
    'balanced(text):',
    '    s ← empty stack',
    '    for c in text:',
    '        if c is an opener: push(s, c)',
    '        else:',
    '            if s is empty: return false',
    '            if pop(s) does not match c: return false',
    '    return s is empty',
  ],
  steps: [
    {
      title: 'Do the brackets pair up?',
      tag: 'Concept',
      body: [
        'Given the text `{[()]}`, we want to know if every opening bracket is closed by the right kind, in the right order.',
        'The most recent unclosed opener is always the one that must close next. "Most recent first" is exactly what a **stack** gives us.',
      ],
      picture: 'Nested boxes: you have to shut the innermost lid before the outer one.',
      lines: [1, 2],
      scene: [str(), st([])],
      panel: [
        { label: 'text', sub: '6 characters', value: '{[()]}' },
        { label: 'stack', sub: 'open brackets', value: 'empty' },
      ],
    },
    {
      title: 'Push the opener {',
      tag: 'Push',
      body: ['Index 0 is `{`, an **opener**. We cannot check it yet, so we push it and remember that it is waiting for a `}`.'],
      lines: [3, 4],
      scene: [scan(0), st(['{'])],
      panel: [
        { label: 'c', sub: 'index 0', value: '{', hot: true },
        { label: 'stack', sub: 'bottom → top', value: '{' },
      ],
    },
    {
      title: 'Push the opener [',
      tag: 'Push',
      body: ['Index 1 is `[`, another opener. It goes on top of `{`, because it has to be closed first.'],
      lines: [3, 4],
      scene: [scan(1), st(['{', '['])],
      panel: [
        { label: 'c', sub: 'index 1', value: '[', hot: true },
        { label: 'stack', sub: 'bottom → top', value: '{ [' },
      ],
    },
    {
      title: 'Push the opener (',
      tag: 'Push',
      body: ['Index 2 is `(`. Pushed. Three brackets are now open, and `(` is the innermost.'],
      lines: [3, 4],
      scene: [scan(2), st(['{', '[', '('])],
      panel: [
        { label: 'c', sub: 'index 2', value: '(', hot: true },
        { label: 'stack', sub: 'bottom → top', value: '{ [ (' },
      ],
    },
    {
      title: ') closes (',
      tag: 'Match',
      body: [
        'Index 3 is `)`, a **closer**. We pop the top of the stack and get `(`. They are the same kind, so this pair is fine.',
        'Had we popped `[` instead, the text would be broken and we could stop right away.',
      ],
      lines: [5, 7],
      scene: [scan(3), st(['{', '[']), note('( matches )', 'accent')],
      panel: [
        { label: 'c', sub: 'index 3', value: ')', hot: true },
        { label: 'popped', sub: 'top of stack', value: '(' },
        { label: 'stack', sub: 'bottom → top', value: '{ [' },
      ],
    },
    {
      title: '] closes [',
      tag: 'Match',
      body: ['Index 4 is `]`. Pop gives `[`, which matches. One opener is left waiting.'],
      lines: [5, 7],
      scene: [scan(4), st(['{']), note('[ matches ]', 'accent')],
      panel: [
        { label: 'c', sub: 'index 4', value: ']', hot: true },
        { label: 'popped', sub: 'top of stack', value: '[' },
        { label: 'stack', sub: 'bottom → top', value: '{' },
      ],
    },
    {
      title: '} closes {',
      tag: 'Match',
      body: ['Index 5 is `}`. Pop gives `{`, a match. The scan is over and the stack is **empty**.'],
      lines: [5, 7],
      scene: [scan(5), st([]), note('{ matches }', 'accent')],
      panel: [
        { label: 'c', sub: 'index 5', value: '}', hot: true },
        { label: 'popped', sub: 'top of stack', value: '{' },
        { label: 'stack', sub: 'open brackets', value: 'empty' },
      ],
    },
    {
      title: 'Balanced, in O(n)',
      tag: 'Result',
      body: [
        'Every closer found its partner and nothing was left open, so `{[()]}` is **balanced**.',
        'Text fails if a closer meets the wrong opener (`([)]`), meets an empty stack (`)(`), or openers remain at the end (`((`). One pass: **O(n)** time, up to O(n) stack space.',
      ],
      lines: [8],
      scene: [str({ tones: { 0: 'mint', 1: 'mint', 2: 'mint', 3: 'mint', 4: 'mint', 5: 'mint' } }), st([]), note('balanced', 'dark')],
      panel: [
        { label: 'result', sub: 'stack empty', value: 'true', hot: true },
        { label: 'time', sub: 'one pass', value: 'O(n)' },
        { label: 'space', sub: 'worst case', value: 'O(n)' },
      ],
    },
  ],
}
