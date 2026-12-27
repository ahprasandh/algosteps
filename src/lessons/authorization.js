// Authorization: roles, ownership checks and attribute rules, all enforced on the server for every request.
const N = {
  ana: { id: 'ana', x: -340, y: -50, label: 'ana', size: 42 },
  bo: { id: 'bo', x: -340, y: 120, label: 'bo', size: 42 },
  api: { id: 'api', x: -180, y: 35, label: 'api', size: 46 },
  docs: { id: 'docs', x: -10, y: 35, label: 'docs', size: 52, h: 24 },
  policy: { id: 'policy', x: -10, y: -130, label: 'policy', size: 56 },
  db: { id: 'db', x: 170, y: 35, label: 'DB', size: 52, h: 30 },
}
const EDGES = [['ana', 'api'], ['bo', 'api'], ['api', 'docs'], ['docs', 'policy'], ['docs', 'db']]

// Role → permission table (RBAC): one row of blocks per role, mint = allowed, ghost = not allowed.
// `hot` = [roleIndex, actionIndex] being checked, `res` = its tone (mint pass / dark deny).
const ROLE_NAMES = ['viewer', 'editor', 'admin']
const ACTS = ['read', 'edit', 'del']
const roles = (hot, res = 'accent') => ROLE_NAMES.map((r, ri) => ({
  type: 'array', id: `role-${r}`, at: [100, 125 + ri * 80], title: r, index: false, cell: 38,
  cells: ACTS.map((a, ai) => {
    const ok = ai <= ri
    const isHot = hot && hot[0] === ri && hot[1] === ai
    return { v: a, tone: isHot ? res : ok ? 'mint' : 'ghost' }
  }),
}))

// `tone` map per node, `tags`, `flow` edges [from, to, tone?], travelling `packets`, extra layers.
const scene = ({ tone = {}, tags = {}, tagTone = {}, flow = [], edge = {}, packets = [], extra = [] }) => [{
  type: 'graph', id: 'sys',
  nodes: Object.keys(N).map((k) => ({ ...N[k], tone: tone[k] || 'stone', tag: tags[k], tagTone: tagTone[k] })),
  edges: EDGES.map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    return { from: a, to: b, tone: f ? f[2] || 'accent' : edge[`${a}-${b}`], flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}, ...extra]

export default {
  panelTitle: 'Access check',
  code: [
    'handle(request):',
    '    user ← sessionOf(request)        // authentication: who',
    '    if user is none: return 401',
    '    doc ← load(request.docId)',
    '    if not allowed(user, action, doc): return 403',
    '    do the action',
    'allowed(user, action, doc):           // deny unless a rule allows',
    '    if action not in perms[user.role]: return false    // RBAC',
    '    if action ≠ read and doc.owner ≠ user and user.role ≠ admin: return false',
    '    return user.team = doc.team and doc.status ≠ locked  // ABAC',
  ],
  steps: [
    {
      title: 'Who vs what',
      tag: 'Concept',
      body: [
        'Bo is logged in: **authentication** already proved who he is. Now he asks to delete doc 7. Whether he may is **authorization**.',
        'They fail differently: no valid login gets `401 Unauthorized`, a known user without permission gets `403 Forbidden`.',
      ],
      picture: 'A hotel key card proves you are a guest, but it opens only your own room.',
      lines: [1, 2, 3],
      scene: scene({ tone: { bo: 'accent', api: 'mint' }, tags: { bo: 'DELETE doc 7', api: 'logged in' }, tagTone: { bo: 'accent' }, flow: [['bo', 'api']], packets: [{ id: 'r', from: 'bo', to: 'api', t: 0.55 }] }),
      panel: [
        { label: 'authn', sub: 'who is this?', value: 'bo', hot: true },
        { label: 'authz', sub: 'may bo delete doc 7?', value: '?' },
      ],
    },
    {
      title: 'Roles hold permissions',
      tag: 'RBAC',
      body: [
        'Listing permissions per person does not scale. With **role-based access control** each user gets a role, and each role gets a set of actions.',
        'Here 3 roles cover everyone: viewers read, editors read and edit, admins can also delete. Bo is a viewer; Ana is an editor.',
      ],
      lines: [8],
      scene: scene({ tone: { ana: 'blush', bo: 'blush' }, tags: { ana: 'editor', bo: 'viewer' }, extra: roles() }),
      panel: [
        { label: 'roles', sub: 'viewer, editor, admin', value: 3, hot: true },
        { label: 'actions', sub: 'read, edit, del', value: 3 },
        { label: 'bo', sub: 'role', value: 'viewer' },
      ],
    },
    {
      title: 'Check on the server',
      tag: 'Enforce',
      body: [
        'The docs service checks Bo’s request: viewer + `del` → **no**. It returns 403 and deletes nothing.',
        'The app also hides the delete button for viewers, but that is only for comfort. Anyone can send a request without the app, so the **server** must decide, on every request and every endpoint.',
      ],
      lines: [5, 8],
      scene: scene({ tone: { docs: 'accent', bo: 'blush' }, tags: { docs: '403' }, tagTone: { docs: 'accent' }, flow: [['bo', 'api'], ['api', 'docs']], edge: { 'docs-db': 'ghost' }, packets: [{ id: 'r', from: 'api', to: 'docs', t: 0.75, tone: 'dark' }], extra: roles([0, 2], 'dark') }),
      panel: [
        { label: 'bo → del', sub: 'viewer row', value: 'no', hot: true },
        { label: 'response', sub: 'Forbidden', value: 403 },
        { label: 'DB touched', sub: '', value: 'no' },
      ],
    },
    {
      title: 'Trust only the server',
      tag: 'Enforce',
      body: [
        'The server takes the user and role from its own session or a token it signed, never from the request body. A field like `role: admin` sent by the client is simply ignored.',
        'Roles are looked up fresh or cached for at most **60 s**, so a removed role stops working within a minute.',
      ],
      lines: [2, 8],
      scene: scene({ tone: { api: 'accent', bo: 'blush' }, tags: { api: 'role from session' }, tagTone: { api: 'accent' }, flow: [['bo', 'api']], packets: [{ id: 'r', from: 'bo', to: 'api', t: 0.55, tone: 'dark', label: 'role: admin' }], extra: roles([0, 2], 'dark') }),
      panel: [
        { label: 'role source', sub: 'session / signed token', value: 'server', hot: true },
        { label: 'role cache', sub: 'max age', value: '60 s' },
      ],
    },
    {
      title: 'Is it yours?',
      tag: 'Ownership',
      body: [
        'Ana is an editor, so `edit` passes the role check. But she asks to edit **doc 9**, which belongs to Cy.',
        'A role says which *kinds* of action are allowed; an **ownership check** asks about *this* object. Doc 9’s owner is Cy, not Ana, so: 403. Changing the id in a URL must never be enough to reach someone else’s data.',
      ],
      lines: [4, 9],
      scene: scene({ tone: { ana: 'blush', docs: 'accent', db: 'blush' }, tags: { ana: 'edit doc 9', db: 'owner: cy', docs: '403' }, tagTone: { docs: 'accent' }, flow: [['ana', 'api'], ['api', 'docs'], ['docs', 'db']], packets: [{ id: 'r', from: 'docs', to: 'db', t: 0.5, label: 'load' }], extra: roles([1, 1], 'accent') }),
      panel: [
        { label: 'role check', sub: 'editor → edit', value: 'yes' },
        { label: 'owner check', sub: 'doc 9 owner = cy', value: 'no', hot: true },
        { label: 'response', sub: '', value: 403 },
      ],
    },
    {
      title: 'Rules on attributes',
      tag: 'ABAC',
      body: [
        'Some rules need more than a role: "edit only docs of your own team, and never a locked doc". **Attribute-based access control** decides from facts about the user, the object and the context.',
        'Ana edits doc 7: owner ana, team sales = her team sales, status draft (not locked). Every rule passes: **allowed**.',
      ],
      lines: [7, 10],
      scene: scene({ tone: { ana: 'blush', policy: 'accent', docs: 'mint' }, tags: { policy: 'team ✓ draft ✓', ana: 'edit doc 7' }, tagTone: { policy: 'accent' }, flow: [['ana', 'api'], ['api', 'docs'], ['docs', 'policy']], packets: [{ id: 'r', from: 'docs', to: 'policy', t: 0.5, tone: 'mint' }] }),
      panel: [
        { label: 'user.team', sub: 'ana', value: 'sales' },
        { label: 'doc.team', sub: 'doc 7', value: 'sales' },
        { label: 'doc.status', sub: 'not locked', value: 'draft', hot: true },
      ],
    },
    {
      title: 'One place for the rules',
      tag: 'Policy',
      body: [
        'If every service writes its own checks, they drift apart. Many teams put the rules in one **policy** engine or shared library; each service asks it "may user U do A on object O?"',
        'Answers come back in about **1 ms**. Anything no rule allows is denied, and every decision is logged so you can later see who accessed what.',
      ],
      lines: [7],
      scene: scene({ tone: { policy: 'accent', docs: 'blush' }, tags: { policy: 'deny by default', db: 'audit log' }, tagTone: { db: 'quiet' }, flow: [['docs', 'policy'], ['docs', 'db']] }),
      panel: [
        { label: 'decision', sub: 'per request', value: '~1 ms', hot: true },
        { label: 'no matching rule', sub: '', value: 'deny' },
      ],
    },
    {
      title: 'The full check',
      tag: 'Result',
      body: [
        'Every request: **who** (session, else 401) → **role** allows the action → **ownership** of this object → **attribute** rules → act, else 403.',
        'Give each role the least it needs. The cost is about 1 ms per request, far cheaper than one leaked document.',
      ],
      lines: [1, 2, 3, 4, 5, 6],
      scene: scene({ tone: { api: 'mint', docs: 'mint', policy: 'mint', bo: 'dim' }, tags: { api: '401?', docs: '403?' }, extra: roles() }),
      panel: [
        { label: 'checks', sub: 'role, owner, attributes', value: 3, hot: true },
        { label: 'cost', sub: 'per request', value: '~1 ms' },
        { label: 'default', sub: 'when unsure', value: 'deny' },
      ],
    },
  ],
}
