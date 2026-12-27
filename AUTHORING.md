# Writing a lesson

A lesson is one plain JS file: `src/lessons/<slug>.js`, where `<slug>` comes from `src/data/course.js`.
The app picks it up automatically. No Vue code is needed: the shared engine draws the isometric scene
from the data you describe for each step, and animates between steps.

`src/lessons/arrays.js` is the reference example. `src/lessons/_demo.js` shows every layer type.

## File shape

```js
export default {
  panelTitle: 'Call stack',            // heading of the side "state" card (string)
  code: [                              // pseudocode, 4–14 lines, 4-space indents, // comments allowed
    'binarySearch(a, target):',
    '    lo ← 0, hi ← n − 1',
  ],
  steps: [                             // 6–9 steps
    {
      title: 'Halve the range',        // short, sentence case, ≤ 32 chars (shows in the step strip)
      tag: 'Step',                     // one/two-word chip: Concept, Step, Compare, Swap, Base case, Result…
      body: ['1–3 short paragraphs. **bold** and `code` work.'],
      picture: 'Optional everyday analogy (one sentence).',  // use on ~2 steps per lesson, usually step 1
      lines: [2],                      // 1-based pseudocode lines to highlight
      scene: [ /* layers, see below */ ],
      panel: [                         // 1–5 rows for the side card
        { label: 'lo', sub: 'left edge', value: 0, hot: true },
      ],
    },
  ],
}
```

You may use helper functions/loops in the file to generate steps (for example, running the algorithm and
recording frames). Keep the file self-contained: no imports.

## Scene layers

Each step's `scene` is an array of layers. Give each layer a stable `id` when there is more than one layer
of the same type, and keep ids identical across steps so blocks glide instead of popping.

`at: [X, Y]` positions a layer in *plan* units: X ≈ screen pixels to the right, Y ≈ screen pixels down.
Rows of cells run diagonally down-right (isometric). Typical spacing between separate layers: 150–260 units.
The camera auto-fits all steps of the lesson, so you do not set a viewBox.

**Tones** (for cells/nodes): `stone` (default), `accent` (coral, the thing being worked on now), `blush`
(secondary highlight: a range, a frontier, a visited set), `dark` (finished/settled/wall), `mint` (found/
success, use sparingly), `ghost` (empty dashed slot), `dim` (faded, out of play).

| type | key fields |
| --- | --- |
| `array` | `cells: [v \| {v, tone, lift, h}]`, `hot: [i]`, `tones: {i: tone}`, `pointers: [{i, label, tone}]`, `range: {from, to, label, tone}`, `title`, `index: false`, `labels: [...]` (custom labels under cells), `start` (first index), `bars: true` (height ∝ value, for sorting), `barScale`, `cell`, `gap`, `base: false` |
| `grid` | `rows: [[v \| {v, tone, h, skip}]]`, `hot: [[r, c]]`, `tones: {'r,c': tone}`, `colLabels`, `rowLabels`, `marks: [{r, c, label, tone}]`, `title`, `cell` |
| `stack` | `items: [v \| {label, tone}]` bottom first (top is coral automatically, `topHot: false` to stop it), `title`, `w`, `d`, `gap` |
| `list` | `nodes: [v \| {v, tone, pos, row, lift, id}]`, `links: [{from, to, tone, bend}]` (default i→i+1, `to: null` draws a "null" end), `double: true`, `hot`, `pointers: [{i, label, tone}]`, `title` |
| `graph` | `nodes: [{id, x, y, label, tone, tag, tagTone}]` (x/y plan units, ~100–160 apart), `edges: [{from, to, w, tone, directed, bend}]`, `directed: true`, `title` |
| `tree` | `root: {v, tone, tag, edgeTone, children: [left, right]}` (null = missing child). Binary trees keep in-order left→right. `nary: true` for tries/general trees. `dx`, `dy` spacing |
| `buckets` | `buckets: [[v \| {v, tone}], ...]` (each a chain), `hot: [i]`, `labels`, `slotText` (text on the slot itself) |
| `block` | a single free block: `at, v, w, d, h, z, tone` |
| `tag` | free label: `at, z, text, tone ('dark' \| 'accent' \| 'quiet'), dx, dy` |
| `text` | floor caption: `at, text, cls ('ftitle' \| 'idx' \| 'blabel')` |

Edge/link tones: `accent` (active path), `dark` (chosen/settled), `dim`, `ghost` (dashed).

Values should be short (≤ 4 chars) so they fit on a block. Prefer small inputs: 5–8 array items, 4–7 graph
nodes, trees of ≤ 9 nodes, grids ≤ 6×6. At most ~8 tags per step (the validator fails at 18).

## Writing style

- Write everything in your own words. Plain, friendly, concrete. Short sentences. No filler.
- Step 1 states the problem/idea and usually has a `picture` analogy. The last step gives the result and the
  cost (time/space in Big-O) in one or two sentences.
- Every step must change the scene in a visible way that matches the text.
- Use the same small worked example all the way through a lesson; make the numbers in the text match the scene.
- Pseudocode is language-neutral (`←` for assignment, `for … in …`, `while`, `return`).
- Use `**bold**` for the one key term per step, not for decoration.

## Checking your work

```bash
node scripts/validate.mjs <slug>          # must print 0 problem(s)
bash scripts/sheet.sh <slug> <outDir>     # renders every step into <outDir>/<slug>-sheet.png
```

Look at the sheet: blocks must not overlap each other confusingly, tags must not pile on top of each other,
and the highlighted things must match the step text.

## System Design lessons

System Design topics live in the second track (`sd` in `src/data/course.js`). They use the same file format.
`src/lessons/request-lifecycle.js` is the reference: copy its pattern of defining nodes once at the top and
a `scene({...})` helper that sets tones, tags, flowing edges and packets per step.

Extra graph features for architecture diagrams:

- **Node size**: `size` per node (default 30; services usually 40–56) and `h` for height (databases taller, e.g. 26–32).
  Wider blocks fit longer labels (about size/9 characters at normal size). Keep labels short: `app`, `LB`, `DB`,
  `cache`, `queue`, `CDN`, `user`, `api`, `auth`, `S3`, `kafka`, `w1`, `w2`…
- **Flowing traffic**: edge `flow: true` animates dashes from `from` → `to`; `flow: 'back'` animates the other way.
  Combine with `tone: 'accent'` for the active path.
- **Packets**: graph `packets: [{ id, from, to, t, tone, label }]` draws a small block on the edge at fraction `t`
  (0 = at `from`, 1 = at `to`). Keep the same `id` across steps and change `t` / `from` / `to` to make it travel.
  Use tone `dark` for a failed/dropped request, `mint` for success.
- **Failure**: show a dead server with tone `dark` and tag `down`; dropped edges with tone `ghost` or `dim`.
- Numbers matter in system design: give concrete, plausible figures (requests/s, latency in ms, sizes) and show
  them in the side panel. Do the arithmetic correctly.
