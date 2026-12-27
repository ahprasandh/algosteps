// Naive substring search: slide the pattern along the text, one row behind it one shift at a time.
const COS = Math.cos(Math.PI / 6)
// Convert a world offset (x along the row, y toward the viewer) into plan units for `at`.
const W = (wx, wy) => [((wx - wy) / 2) * 2 * COS, (wx + wy) / 2]

const TEXT = 'ABABABC'.split('')
const PAT = 'ABABC'.split('')
const STEP = 40 // cell 34 + gap 6
const BACK = -54 // the pattern row runs just behind the text row, letter beside letter

// s: shift, done: number of matched chars, cur: index (in pattern) being compared now,
// bad: index that mismatched, found: full match, twice: mark the re-read text cells
function scene({ s = 0, done = 0, cur = null, bad = null, found = false, twice = false }) {
  const tTones = {}, pTones = {}
  for (let j = 0; j < done; j++) { tTones[s + j] = found ? 'mint' : 'blush'; pTones[j] = found ? 'mint' : 'blush' }
  if (cur !== null) { tTones[s + cur] = 'accent'; pTones[cur] = 'accent' }
  if (bad !== null) { tTones[s + bad] = 'dark'; pTones[bad] = 'dark' }
  if (twice) { tTones[2] = 'accent'; tTones[3] = 'accent' }
  const k = bad ?? cur
  let ptr = []
  if (k !== null) ptr = [{ i: k, label: bad !== null ? `${TEXT[s + k]} ≠ ${PAT[k]}` : `i = ${s + k}`, tone: bad !== null ? 'dark' : 'accent' }]
  if (found && !twice) ptr = [{ i: 0, label: `match at ${s}`, tone: 'dark' }]
  return [
    {
      type: 'array', id: 'text', title: 'text', cells: TEXT, tones: tTones,
      pointers: twice ? [{ i: 2, label: 'read twice', tone: 'accent' }] : [],
    },
    {
      type: 'array', id: 'pat', at: W(s * STEP, BACK), index: false,
      cells: PAT, tones: pTones, pointers: twice ? [] : ptr,
    },
    { type: 'text', id: 'plabel', at: W(s * STEP + PAT.length * STEP + 8, BACK + 17), text: `pattern · shift ${s}`, cls: 'ftitle', anchor: 'start' },
  ]
}

export default {
  panelTitle: 'Search state',
  code: [
    'naiveSearch(text, pat):',
    '    n ← length(text), m ← length(pat)',
    '    for s from 0 to n − m:           // each shift',
    '        j ← 0',
    '        while j < m and text[s + j] = pat[j]:',
    '            j ← j + 1',
    '        if j = m: return s            // full match',
    '    return −1                         // nowhere',
  ],
  steps: [
    {
      title: 'Find a word in a line',
      tag: 'Concept',
      body: [
        '**Pattern matching** asks: where does a short string (the pattern) appear inside a longer one (the text)?',
        'Our text is `ABABABC` (7 letters) and our pattern is `ABABC` (5 letters). We line the pattern up beside the text and check whether the letters agree.',
      ],
      picture: 'Sliding a paper stencil along a sentence until every letter shows through a hole.',
      lines: [1, 2],
      scene: scene({ s: 0 }),
      panel: [
        { label: 'n', sub: 'text length', value: 7 },
        { label: 'm', sub: 'pattern length', value: 5 },
        { label: 'shifts', sub: 'n − m + 1 to try', value: 3 },
      ],
    },
    {
      title: 'Compare left to right',
      tag: 'Compare',
      body: [
        'At **shift** 0 the pattern starts at text index 0. Compare one pair of letters at a time.',
        'A = A, B = B, A = A, B = B. Four letters agree so far, and we are now looking at text index 4.',
      ],
      lines: [3, 4, 5, 6],
      scene: scene({ s: 0, done: 4, cur: 4 }),
      panel: [
        { label: 's', sub: 'shift', value: 0 },
        { label: 'j', sub: 'letters matched', value: 4, hot: true },
        { label: 'compares', sub: 'so far', value: 4 },
      ],
    },
    {
      title: 'A mismatch ends the shift',
      tag: 'Mismatch',
      body: [
        'Text index 4 holds A, but the pattern wants C. One wrong letter is enough: the pattern does not start at 0.',
        'That was the **5th comparison** at this shift.',
      ],
      lines: [5, 7],
      scene: scene({ s: 0, done: 4, bad: 4 }),
      panel: [
        { label: 's', sub: 'shift', value: 0 },
        { label: 'j', sub: 'stopped at', value: 4, hot: true },
        { label: 'compares', sub: 'so far', value: 5 },
      ],
    },
    {
      title: 'Slide by one, start over',
      tag: 'Shift',
      body: [
        'The naive method slides the pattern one place right and starts again from the pattern\'s first letter.',
        'At shift 1 the text has B where the pattern wants A, so this shift fails on the very first check.',
      ],
      lines: [3, 4, 5],
      scene: scene({ s: 1, done: 0, bad: 0 }),
      panel: [
        { label: 's', sub: 'shift', value: 1, hot: true },
        { label: 'j', sub: 'stopped at', value: 0 },
        { label: 'compares', sub: 'so far', value: 6 },
      ],
    },
    {
      title: 'Shift 2: re-reading letters',
      tag: 'Compare',
      body: [
        'At shift 2, the first four letters agree again: A, B, A, B.',
        'Text indices 2 and 3 were already read at shift 0. The naive search **forgets** what it saw and reads them again.',
      ],
      lines: [5, 6],
      scene: scene({ s: 2, done: 4, cur: 4 }),
      panel: [
        { label: 's', sub: 'shift', value: 2 },
        { label: 'j', sub: 'letters matched', value: 4, hot: true },
        { label: 'compares', sub: 'so far', value: 10 },
      ],
    },
    {
      title: 'All five letters agree',
      tag: 'Found',
      body: [
        'Text index 6 is C and so is the last pattern letter. Five agreements in a row means j reached m = 5: a **full match**.',
        'We return the shift, 2. The pattern sits at text indices 2 to 6.',
      ],
      lines: [7],
      scene: scene({ s: 2, done: 5, found: true }),
      panel: [
        { label: 'result', sub: 'match starts at', value: 2, hot: true },
        { label: 'compares', sub: 'total', value: 11 },
      ],
    },
    {
      title: 'The cost of forgetting',
      tag: 'Result',
      body: [
        'Each shift can compare up to m letters, and there are n − m + 1 shifts, so the worst case is **O(n · m)** time with O(1) extra space.',
        'A text like `AAAAAAAA` with pattern `AAAB` hits that worst case. KMP, the next lesson, removes the re-reading.',
      ],
      lines: [3, 5],
      scene: scene({ s: 2, done: 5, found: true, twice: true }),
      panel: [
        { label: 'time', sub: 'worst case', value: 'O(nm)', hot: true },
        { label: 'space', sub: 'extra', value: 'O(1)' },
      ],
    },
  ],
}
