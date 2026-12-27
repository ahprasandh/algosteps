// A trie holding car, cat, do; then insert cup; then prefix lookups for "ca" and "cow".
// Nodes are keyed by the prefix they spell ('' is the root), so blocks glide as the trie grows.
// Dark blocks mark the end of a stored word.

// words: stored words; look: { tones, tags, tagTones, edges, ghost: [prefix], extra: [prefix] } keyed by prefix
// (ghost = dashed missing node, extra = a real node that does not end a word yet)
function trie(words, look = {}) {
  const prefixes = new Set([''])
  words.forEach((w) => { for (let i = 1; i <= w.length; i++) prefixes.add(w.slice(0, i)) })
  ;[...(look.ghost || []), ...(look.extra || [])].forEach((p) => prefixes.add(p))
  const ends = new Set(words)
  const node = (p) => {
    const kids = [...prefixes].filter((q) => q.length === p.length + 1 && q.startsWith(p)).sort()
    const ghost = (look.ghost || []).includes(p)
    return {
      v: p === '' ? '' : p[p.length - 1],
      id: 'p:' + p,
      tone: ghost ? 'ghost' : look.tones?.[p] || (ends.has(p) ? 'dark' : undefined),
      tag: look.tags?.[p], tagTone: look.tagTones?.[p],
      edgeTone: ghost ? 'ghost' : look.edges?.[p],
      children: kids.map(node),
    }
  }
  return { type: 'tree', id: 't', nary: true, dx: 84, dy: 92, root: node('') }
}
const W0 = ['car', 'cat', 'do']
const W1 = ['car', 'cat', 'cup', 'do']

export default {
  panelTitle: 'Trie',
  code: [
    'node: { children: map letter → node, isWord }',
    'insert(root, word):',
    '    node ← root',
    '    for ch in word:',
    '        if ch not in node.children: node.children[ch] ← new node',
    '        node ← node.children[ch]',
    '    node.isWord ← true',
    'startsWith(root, prefix):',
    '    node ← root',
    '    for ch in prefix:',
    '        if ch not in node.children: return false',
    '        node ← node.children[ch]',
    '    return true                // every word below node matches',
  ],
  steps: [
    {
      title: 'A tree spelled letter by letter',
      tag: 'Concept',
      body: [
        'A **trie** (prefix tree) stores words by spelling them out from the root, one letter per level. A node can have as many children as there are letters.',
        'This one holds car, cat and do. Reading down any path spells a prefix.',
      ],
      picture: 'Phone autocomplete: after you type “ca”, it already knows every word that could follow.',
      lines: [1],
      scene: [trie(W0, { tones: { '': 'blush' }, tags: { '': 'root' } })],
      panel: [
        { label: 'words', value: 'car cat do' },
        { label: 'nodes', sub: 'plus the root', value: 6 },
      ],
    },
    {
      title: 'Shared prefixes share nodes',
      tag: 'Prefix',
      body: [
        'car and cat both start with c, a. Instead of storing those letters twice, they share one **path**, and split only at the last letter.',
        'The more words overlap, the more space the trie saves.',
      ],
      lines: [4, 5, 6],
      scene: [trie(W0, {
        tones: { c: 'accent', ca: 'accent' },
        tags: { ca: 'shared', car: 'car', cat: 'cat' },
        tagTones: { ca: 'accent' },
        edges: { c: 'accent', ca: 'accent' },
      })],
      panel: [
        { label: 'shared', sub: 'stored once', value: 'c a', hot: true },
        { label: 'split at', value: 'r / t' },
      ],
    },
    {
      title: 'Marking where words end',
      tag: 'Word end',
      body: [
        'Reaching a node does not mean a word is stored there: “ca” is on the path to car but is not a word itself.',
        'So each node carries an **isWord** flag. Here the dark nodes r, t and o have it set.',
      ],
      lines: [1, 7],
      scene: [trie(W0, {
        tags: { ca: 'not a word', car: 'word', cat: 'word', do: 'word' },
      })],
      panel: [
        { label: 'isWord', sub: 'car, cat, do', value: 3, hot: true },
        { label: '"ca"', sub: 'isWord = false', value: 'no' },
      ],
    },
    {
      title: 'Insert cup: reuse what exists',
      tag: 'Insert',
      body: [
        'To insert cup, start at the root and follow c, which already exists.',
        'Under c there is only a. There is no u child yet, so a **new node** is created for it.',
      ],
      lines: [4, 5],
      scene: [trie(W0, {
        extra: ['cu'],
        tones: { c: 'blush', cu: 'accent' },
        tags: { c: 'exists', cu: 'new' },
        tagTones: { cu: 'accent' },
        edges: { c: 'accent', cu: 'accent' },
      })],
      panel: [
        { label: 'word', value: 'cup' },
        { label: 'reused', value: 'c' },
        { label: 'created', value: 'u', hot: true },
      ],
    },
    {
      title: 'Finish the word',
      tag: 'Insert',
      body: [
        'p is missing too, so it is created under u. After the last letter, the node’s **isWord** flag is set, so p turns dark.',
        'Insert touched one node per letter: three steps for a three-letter word.',
      ],
      lines: [6, 7],
      scene: [trie(W1, {
        tones: { c: 'blush', cu: 'blush' },
        tags: { cup: 'cup' },
        tagTones: { cup: 'accent' },
        edges: { c: 'accent', cu: 'accent', cup: 'accent' },
      })],
      panel: [
        { label: 'words', value: 4 },
        { label: 'steps', sub: 'one per letter', value: 3, hot: true },
      ],
    },
    {
      title: 'Prefix lookup: everything under ca',
      tag: 'Lookup',
      body: [
        'startsWith("ca"): follow c then a. Both exist, so the answer is yes.',
        'Better still, the whole subtree under that node is exactly the set of words starting with ca: **car** and **cat**.',
      ],
      lines: [9, 10, 11, 12, 13],
      scene: [trie(W1, {
        tones: { c: 'blush', ca: 'accent', car: 'mint', cat: 'mint' },
        tags: { ca: 'end of "ca"', car: 'car', cat: 'cat' },
        tagTones: { ca: 'accent' },
        edges: { c: 'accent', ca: 'accent', car: 'accent', cat: 'accent' },
      })],
      panel: [
        { label: 'prefix', value: 'ca' },
        { label: 'matches', value: 'car, cat', hot: true },
      ],
    },
    {
      title: 'A missing letter ends it',
      tag: 'Lookup',
      body: [
        'startsWith("cow"): c exists, but c has no o child. The walk stops right there and returns **false**.',
        'We never even look at w, and no other branch is visited.',
      ],
      lines: [11],
      scene: [trie(W1, {
        ghost: ['co'],
        tones: { c: 'accent' },
        tags: { c: 'no o child' },
        tagTones: { c: 'accent' },
        edges: { c: 'accent' },
      })],
      panel: [
        { label: 'prefix', value: 'cow' },
        { label: 'stopped at', value: 'c' },
        { label: 'result', value: 'false', hot: true },
      ],
    },
    {
      title: 'Cost depends on word length',
      tag: 'Result',
      body: [
        'Insert, search and prefix lookup each take **O(L)** steps for a word of length L, no matter how many words are stored.',
        'The price is memory: every node needs room for its child links. Tries shine for autocomplete, spell checkers and routing tables.',
      ],
      lines: [2, 8],
      scene: [trie(W1)],
      panel: [
        { label: 'words', value: 4 },
        { label: 'nodes', sub: 'plus the root', value: 8 },
        { label: 'per op', value: 'O(L)', hot: true },
      ],
    },
  ],
}
