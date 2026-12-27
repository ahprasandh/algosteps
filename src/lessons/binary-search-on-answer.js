// Binary search on the answer: smallest eating speed that finishes piles [3, 6, 7, 11] within 8 hours.
const piles = [3, 6, 7, 11]
const LIMIT = 8
const speeds = Array.from({ length: 11 }, (_, i) => i + 1) // candidate answers 1..11
const hoursAt = (k) => piles.reduce((s, p) => s + Math.ceil(p / k), 0)
const ok = (k) => hoursAt(k) <= LIMIT

// Run the search for real and record every probe, so the steps can never disagree with the maths.
const probes = []
{
  let lo = 1, hi = 11
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    const good = ok(mid)
    probes.push({ lo, hi, mid, hours: hoursAt(mid), good })
    if (good) hi = mid
    else lo = mid + 1
  }
  probes.push({ lo, hi, done: true })
}

// Piles drawn as bars; under each pile, the hours it takes at speed k.
const pileLayer = (k) => ({
  type: 'array', id: 'piles', title: 'piles', bars: true, barScale: 4, cells: piles,
  tone: k ? 'blush' : 'stone',
  ...(k ? { labels: piles.map((p) => `${Math.ceil(p / k)}h`) } : { index: false }),
})

// The answer space: one block per candidate speed. Known-bad speeds are dim, known-good are mint.
const space = ({ lo, hi, mid, known = {}, extra = {} }) => {
  const tones = {}
  speeds.forEach((k, i) => {
    if (known[k] === true) tones[i] = 'mint'
    else if (known[k] === false) tones[i] = 'dim'
    else if (k < lo || k > hi) tones[i] = 'dim'
  })
  const pointers = []
  if (lo !== undefined) pointers.push({ i: lo - 1, label: 'lo' })
  if (hi !== undefined && hi !== lo) pointers.push({ i: hi - 1, label: 'hi' })
  if (mid !== undefined) {
    tones[mid - 1] = 'accent'
    pointers.push({ i: mid - 1, label: 'mid', tone: 'accent' })
  }
  return {
    type: 'array', id: 'speeds', title: 'speed', at: [-40, 150], cells: speeds, index: false,
    cell: 30, tones, pointers, ...extra,
  }
}

// What we have learned after each probe.
const learned = (n) => {
  const k = {}
  probes.slice(0, n).forEach((p) => { if (!p.done) k[p.mid] = p.good })
  return k
}

const P = probes
const verdict = (p) => (p.good ? `${p.hours} ≤ 8, fast enough` : `${p.hours} > 8, too slow`)

export default {
  panelTitle: 'Search over speeds',
  code: [
    'minSpeed(piles, H):',
    '    lo ← 1, hi ← max(piles)          // range of possible answers',
    '    while lo < hi:',
    '        mid ← (lo + hi) / 2',
    '        if hours(mid) ≤ H: hi ← mid    // works: try slower',
    '        else: lo ← mid + 1             // too slow: go faster',
    '    return lo',
    '',
    'hours(k):  sum of ⌈p / k⌉ over all piles',
  ],
  steps: [
    {
      title: 'Find the smallest speed',
      tag: 'Concept',
      body: [
        'Four piles of bananas: **3, 6, 7, 11**. Each hour you eat up to k bananas from a single pile, so at speed 3 a pile of 7 takes ⌈7/3⌉ = 3 hours.',
        'What is the slowest speed that finishes everything within **8 hours**?',
      ],
      picture: 'Choosing the lowest gear on a bike that still gets you up the hill on time.',
      lines: [1, 9],
      scene: [pileLayer(0)],
      panel: [
        { label: 'piles', sub: 'bananas', value: '3 6 7 11' },
        { label: 'H', sub: 'hours allowed', value: LIMIT, hot: true },
      ],
    },
    {
      title: 'Search the answers, not the data',
      tag: 'Idea',
      body: [
        'The answer is some speed between 1 and 11 (eating faster than the biggest pile never helps). Lay those out as a row of candidates.',
        'Key fact: if speed k is fast enough, every faster speed is too. The yes/no answers form one **monotone** run: no, no, …, no, yes, yes, …. Binary search can find where it flips.',
      ],
      lines: [2],
      scene: [pileLayer(0), space({ lo: 1, hi: 11 })],
      panel: [
        { label: 'lo', sub: 'slowest guess', value: 1, hot: true },
        { label: 'hi', sub: 'largest pile', value: 11, hot: true },
      ],
    },
    ...P.slice(0, 4).map((p, n) => ({
      title: `Try speed ${p.mid}`,
      tag: p.good ? 'Works' : 'Too slow',
      body: [
        n === 0
          ? `Middle of 1..11 is **${p.mid}**. At that speed the piles take ${piles.map((x) => Math.ceil(x / p.mid)).join(' + ')} = ${p.hours} hours.`
          : `The window is ${p.lo}..${p.hi}, so try **${p.mid}**: ${piles.map((x) => Math.ceil(x / p.mid)).join(' + ')} = ${p.hours} hours.`,
        p.good
          ? `${p.hours} ≤ 8, so ${p.mid} works. It might not be the smallest, so keep it in play: \`hi ← ${p.mid}\`.`
          : `${p.hours} > 8, so ${p.mid} is too slow, and so is everything below it: \`lo ← ${p.mid + 1}\`.`,
      ],
      lines: p.good ? [4, 5] : [4, 6],
      scene: [pileLayer(p.mid), space({ lo: p.lo, hi: p.hi, mid: p.mid, known: learned(n) })],
      panel: [
        { label: 'mid', sub: 'speed tried', value: p.mid, hot: true },
        { label: 'hours', sub: verdict(p), value: p.hours },
        p.good ? { label: 'hi', sub: 'new right edge', value: p.mid } : { label: 'lo', sub: 'new left edge', value: p.mid + 1 },
      ],
    })),
    {
      title: 'lo meets hi',
      tag: 'Result',
      body: [
        `Now \`lo = hi = ${P[4].lo}\`. Speed 3 was too slow and speed 4 works, so **4** (taking 1 + 2 + 2 + 3 hours) is the smallest speed that finishes in 8 hours.`,
        'Four checks instead of trying all 11 speeds.',
      ],
      lines: [3, 7],
      scene: [
        pileLayer(P[4].lo),
        space({ known: { 1: false, 2: false, 3: false, 4: true, 5: true, 6: true }, extra: { pointers: [{ i: P[4].lo - 1, label: 'answer', tone: 'accent' }] } }),
      ],
      panel: [
        { label: 'answer', sub: 'minimum speed', value: P[4].lo, hot: true },
        { label: 'hours', sub: 'at speed 4', value: hoursAt(4) },
        { label: 'checks', sub: 'hours() calls', value: 4 },
      ],
    },
    {
      title: 'The pattern and its cost',
      tag: 'Cost',
      body: [
        'Use this whenever a question asks for the **smallest (or largest) value that works** and "works" only flips once: ship capacity, minimum time, largest gap.',
        'Each check costs O(n) here, and we need O(log M) checks for answers up to M, so **O(n log M)** time and O(1) space.',
      ],
      lines: [2, 3, 4, 5, 6],
      scene: [
        pileLayer(4),
        space({ known: Object.fromEntries(speeds.map((k) => [k, ok(k)])), extra: { range: { from: 3, to: 10, label: 'all work' } } }),
      ],
      panel: [
        { label: 'checks', sub: 'binary search', value: 'O(log M)' },
        { label: 'each check', sub: 'sum over piles', value: 'O(n)' },
        { label: 'total', sub: 'time', value: 'O(n log M)', hot: true },
      ],
    },
  ],
}
