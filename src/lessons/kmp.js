// KMP search. Same example as the naive lesson: text ABABABC, pattern ABABC.
// Rows from back to front: lps table, pattern, text. The lps row slides with the pattern.
const COS = Math.cos(Math.PI / 6)
// Convert a world offset (x along the row, y toward the viewer) into plan units for `at`.
const W = (wx, wy) => [((wx - wy) / 2) * 2 * COS, (wx + wy) / 2]

const TEXT = 'ABABABC'.split('')
const PAT = 'ABABC'.split('')
const LPS = [0, 0, 1, 2, 0]
const STEP = 40 // cell 34 + gap 6
const ROW = 54 // distance between rows

// s: pattern shift, known: how many lps values are filled, tTones/pTones/lTones: tone maps,
// ptr: { k, label, tone } pointer above lps column k, textDim: fade the text while building the table
function scene({ s = 0, known = 5, tTones = {}, pTones = {}, lTones = {}, ptr = null, textDim = false }) {
  const lpsCells = LPS.map((v, k) => (k < known ? v : { v: '', tone: 'ghost' }))
  return [
    { type: 'array', id: 'text', title: 'text', cells: TEXT, tones: tTones, tone: textDim ? 'dim' : undefined },
    { type: 'array', id: 'pat', at: W(s * STEP, -ROW), cells: PAT, tones: pTones, index: false },
    { type: 'array', id: 'lps', at: W(s * STEP, -2 * ROW), cells: lpsCells, tones: lTones, index: false, pointers: ptr ? [{ i: ptr.k, label: ptr.label, tone: ptr.tone || 'accent' }] : [] },
    { type: 'text', id: 'plabel', at: W(s * STEP + PAT.length * STEP + 8, -ROW + 17), text: `pattern · shift ${s}`, cls: 'ftitle', anchor: 'start' },
    { type: 'text', id: 'llabel', at: W(s * STEP + PAT.length * STEP + 8, -2 * ROW + 17), text: 'lps', cls: 'ftitle', anchor: 'start' },
  ]
}
const fill = (from, to, t, base = {}) => { for (let k = from; k <= to; k++) base[k] = t; return base }

export default {
  panelTitle: 'KMP state',
  code: [
    'buildLPS(pat):',
    '    lps[0] ← 0, len ← 0',
    '    for j from 1 to m − 1:',
    '        while len > 0 and pat[j] ≠ pat[len]: len ← lps[len − 1]',
    '        if pat[j] = pat[len]: len ← len + 1',
    '        lps[j] ← len',
    'kmpSearch(text, pat):',
    '    lps ← buildLPS(pat), j ← 0',
    '    for i from 0 to n − 1:            // i never goes back',
    '        while j > 0 and text[i] ≠ pat[j]:',
    '            j ← lps[j − 1]             // reuse what matched',
    '        if text[i] = pat[j]: j ← j + 1',
    '        if j = m: return i − m + 1',
    '    return −1',
  ],
  steps: [
    {
      title: 'Remember what matched',
      tag: 'Concept',
      body: [
        'Same puzzle as before: find `ABABC` in `ABABABC`. The naive search matched ABAB, failed at text index 4, then slid back and re-read letters it had already seen.',
        '**KMP** (Knuth, Morris, Pratt) keeps that knowledge. Before searching, it studies the pattern once and stores the result in a small table called **lps**.',
      ],
      picture: 'Losing your place in a song and restarting from the chorus you know, not from the first verse.',
      lines: [7, 8],
      scene: scene({ known: 0, tTones: fill(0, 3, 'blush', { 4: 'dark' }), pTones: fill(0, 3, 'blush', { 4: 'dark' }), ptr: { k: 4, label: 'A ≠ C', tone: 'dark' } }),
      panel: [
        { label: 'n', sub: 'text length', value: 7 },
        { label: 'm', sub: 'pattern length', value: 5 },
        { label: 'naive', sub: 'compares used', value: 11 },
      ],
    },
    {
      title: 'Prefix that is also a suffix',
      tag: 'LPS table',
      body: [
        'For each position j, `lps[j]` is the length of the **longest proper prefix** of `pat[0..j]` that is also a suffix of it.',
        'A and AB have none, so 0 and 0. ABA starts and ends with A: 1. ABAB starts and ends with AB: **2**.',
      ],
      lines: [1, 2, 3, 5, 6],
      scene: scene({ known: 4, textDim: true, pTones: { 0: 'blush', 1: 'blush', 2: 'accent', 3: 'accent' }, lTones: { 3: 'accent' }, ptr: { k: 3, label: 'AB … AB' } }),
      panel: [
        { label: 'j', sub: 'prefix pat[0..3]', value: 3 },
        { label: 'lps[3]', sub: 'border AB', value: 2, hot: true },
      ],
    },
    {
      title: 'Finish the table',
      tag: 'LPS table',
      body: [
        'ABABC ends in C, and no prefix of the pattern ends in C, so `lps[4] = 0`.',
        'The table is **[0, 0, 1, 2, 0]**. Building it walks the pattern once, using the same fall-back trick as the search: O(m).',
      ],
      lines: [3, 4, 5, 6],
      scene: scene({ known: 5, textDim: true, pTones: { 4: 'accent' }, lTones: { 4: 'accent' }, ptr: { k: 4, label: 'no border' } }),
      panel: [
        { label: 'j', sub: 'prefix pat[0..4]', value: 4 },
        { label: 'lps[4]', sub: 'no border', value: 0, hot: true },
        { label: 'lps', sub: 'whole table', value: '0 0 1 2 0' },
      ],
    },
    {
      title: 'Search until a mismatch',
      tag: 'Compare',
      body: [
        'Now scan the text with **i**, and count matched pattern letters with **j**.',
        'i = 0 to 3 all match, so j = 4. At i = 4 the text has A but `pat[4]` is C: a mismatch.',
      ],
      lines: [9, 10, 12],
      scene: scene({ tTones: fill(0, 3, 'blush', { 4: 'dark' }), pTones: fill(0, 3, 'blush', { 4: 'dark' }), ptr: { k: 4, label: 'i = 4', tone: 'dark' } }),
      panel: [
        { label: 'i', sub: 'text index', value: 4, hot: true },
        { label: 'j', sub: 'letters matched', value: 4 },
        { label: 'compares', sub: 'so far', value: 5 },
      ],
    },
    {
      title: 'Fall back, keep i',
      tag: 'Fall back',
      body: [
        'We matched ABAB, and `lps[3] = 2` says its last two letters (AB) are also the pattern\'s first two. So set **j ← 2**.',
        'The pattern jumps to shift 2. Text indices 2 and 3 are already known to match, so they are not read again. **i stays at 4**.',
      ],
      lines: [10, 11],
      scene: scene({ s: 2, tTones: fill(2, 3, 'blush', { 4: 'accent' }), pTones: { 0: 'blush', 1: 'blush', 2: 'accent' }, lTones: { 3: 'accent' }, ptr: { k: 3, label: 'lps[3] = 2', tone: 'accent' } }),
      panel: [
        { label: 'i', sub: 'unchanged', value: 4 },
        { label: 'j', sub: 'lps[3]', value: 2, hot: true },
        { label: 'compares', sub: 'so far', value: 5 },
      ],
    },
    {
      title: 'Carry on from i = 4',
      tag: 'Compare',
      body: [
        'Compare text[4] with pat[2]: A = A. Then text[5] = pat[3] (B) and text[6] = pat[4] (C).',
        'j reaches m = 5, a full match. It starts at i − m + 1 = 6 − 5 + 1 = **2**.',
      ],
      lines: [12, 13],
      scene: scene({ s: 2, tTones: fill(2, 6, 'mint'), pTones: fill(0, 4, 'mint'), ptr: { k: 4, label: 'i = 6', tone: 'accent' } }),
      panel: [
        { label: 'i', sub: 'text index', value: 6 },
        { label: 'j', sub: 'letters matched', value: 5, hot: true },
        { label: 'result', sub: 'match starts at', value: 2 },
      ],
    },
    {
      title: 'Linear time',
      tag: 'Result',
      body: [
        'Each text letter was passed once by i, which never moved left. The search used **8** comparisons here instead of the naive 11.',
        'KMP runs in **O(n + m)** time: O(m) to build the table and O(n) to scan. The table takes O(m) extra space.',
      ],
      lines: [9],
      scene: scene({ s: 2, tTones: fill(2, 6, 'mint', { 0: 'dark', 1: 'dark' }), pTones: fill(0, 4, 'mint'), ptr: { k: 0, label: 'match at 2', tone: 'dark' } }),
      panel: [
        { label: 'time', sub: 'build + scan', value: 'O(n+m)', hot: true },
        { label: 'space', sub: 'lps table', value: 'O(m)' },
        { label: 'compares', sub: 'KMP vs naive', value: '8 vs 11' },
      ],
    },
  ],
}
