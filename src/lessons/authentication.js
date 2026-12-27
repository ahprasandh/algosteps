// Authentication: storing passwords, checking a login, MFA, sessions vs JWTs, and login via an identity provider.
const N = {
  user: { id: 'user', x: -330, y: 40, label: 'ana', size: 42 },
  phone: { id: 'phone', x: -330, y: -110, label: 'phone', size: 50 },
  idp: { id: 'idp', x: -130, y: -150, label: 'IdP', size: 46 },
  app: { id: 'app', x: -130, y: 40, label: 'app', size: 50, h: 24 },
  db: { id: 'db', x: 60, y: -50, label: 'users', size: 52, h: 30 },
  store: { id: 'store', x: 60, y: 130, label: 'store', size: 50, h: 22 },
}
const EDGES = [['user', 'phone'], ['user', 'idp'], ['user', 'app'], ['app', 'idp'], ['app', 'db'], ['app', 'store']]

// A small row of blocks under the diagram: the stored user row, or the three parts of a JWT.
const row = (id, cells, labels, title, hot) => ({ type: 'array', id, at: [-330, 190], cells, labels, title, hot: hot === undefined ? [] : [hot], cell: 44 })
const userRow = (hot) => row('row', ['ana', 'salt', 'hash'], ['name', '16 B', '32 B'], 'users row', hot)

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
  panelTitle: 'Ana logs in',
  code: [
    'signup(name, pw):',
    '    salt ← random 16 bytes',
    '    save(name, salt, slowHash(pw, salt))',
    'login(name, pw, code):',
    '    row ← load(name)',
    '    if slowHash(pw, row.salt) ≠ row.hash: fail',
    '    if code is not the current 6 digits: fail   // MFA',
    '    sid ← random 128 bits; store[sid] ← name     // session',
    '    // or: return a signed JWT that expires in 15 min',
    'on every request:',
    '    user ← store[cookie.sid]   // or: check JWT signature + exp',
  ],
  steps: [
    {
      title: 'Who are you?',
      tag: 'Concept',
      body: [
        '**Authentication** answers one question: is this really Ana? It happens once at login, and then every later request has to carry proof of that login.',
        'Deciding what Ana may do is a separate job (authorization, the next lesson).',
      ],
      picture: 'At a hotel desk you show ID once, then use the key card for the rest of your stay.',
      lines: [4],
      scene: scene({ tone: { user: 'accent' }, tags: { user: 'who?' }, tagTone: { user: 'accent' } }),
      panel: [
        { label: 'user', sub: 'trying to log in', value: 'ana', hot: true },
        { label: 'proof needed', sub: 'login, then each request', value: 2 },
      ],
    },
    {
      title: 'Never store the password',
      tag: 'Storage',
      body: [
        'At signup the app picks a random 16-byte **salt** and stores `slowHash(password + salt)`, never the password itself.',
        'The salt makes two users with the same password get different hashes. The hash is deliberately **slow** (about 100 ms, using bcrypt, scrypt or Argon2), so a stolen table is very expensive to guess through.',
      ],
      lines: [1, 2, 3],
      scene: scene({ tone: { db: 'accent' }, tags: { db: 'salt + hash' }, flow: [['app', 'db']], packets: [{ id: 'p', from: 'app', to: 'db', t: 0.55, label: 'save' }], extra: [userRow(2)] }),
      panel: [
        { label: 'salt', sub: 'random, per user', value: '16 B', hot: true },
        { label: 'hash', sub: 'slow on purpose', value: '~100 ms' },
        { label: 'password', sub: 'stored anywhere', value: 'never' },
      ],
    },
    {
      title: 'Check a login',
      tag: 'Login',
      body: [
        'Ana sends her password over **TLS**. The app loads her row, hashes what she typed with the same salt, and compares the result with the stored hash.',
        'Same hash → right password. The app answers "wrong name or password" for every failure, so it does not reveal which accounts exist, and it slows down repeated failures.',
      ],
      lines: [4, 5, 6],
      scene: scene({ tone: { app: 'accent', db: 'blush' }, tags: { app: 'hash match' }, tagTone: { app: 'accent' }, flow: [['user', 'app'], ['app', 'db']], packets: [{ id: 'p', from: 'user', to: 'app', t: 0.55, label: 'pw' }], extra: [userRow(1)] }),
      panel: [
        { label: 'hash check', sub: 'bcrypt cost tuned', value: '~100 ms', hot: true },
        { label: 'failed tries', sub: 'before slow-down', value: 5 },
      ],
    },
    {
      title: 'A second factor',
      tag: 'MFA',
      body: [
        'A password can leak. **Multi-factor authentication** asks for something else Ana has: a 6-digit code from an app on her phone that changes every 30 seconds.',
        'Phone and server share a secret set up once at enrolment, so both compute the same code from the current time. A stolen password alone is no longer enough.',
      ],
      lines: [7],
      scene: scene({ tone: { phone: 'accent', app: 'blush' }, tags: { phone: '482 913' }, tagTone: { phone: 'accent' }, flow: [['phone', 'user'], ['user', 'app']], packets: [{ id: 'p', from: 'user', to: 'app', t: 0.55, label: 'code' }] }),
      panel: [
        { label: 'code', sub: '6 digits', value: '482 913', hot: true },
        { label: 'changes every', sub: 'from the shared secret', value: '30 s' },
        { label: 'possible codes', sub: '10⁶', value: '1,000,000' },
      ],
    },
    {
      title: 'Option A: a session',
      tag: 'Session',
      body: [
        'Ana is in. With a **session**, the app makes a random 128-bit id, saves `sid → ana` in a fast store, and sends the id back in a secure, HTTP-only cookie.',
        'Every later request carries the cookie and costs one store lookup (~1 ms). Logout or "kick this device" is easy: delete the row.',
      ],
      lines: [8, 10, 11],
      scene: scene({ tone: { store: 'accent', user: 'mint' }, tags: { store: 'sid → ana', user: 'cookie' }, flow: [['app', 'store'], ['app', 'user']], packets: [{ id: 'p', from: 'app', to: 'user', t: 0.5, label: 'sid' }] }),
      panel: [
        { label: 'session id', sub: 'random', value: '128 bit', hot: true },
        { label: 'per request', sub: 'store lookup', value: '~1 ms' },
        { label: 'idle timeout', sub: 'then log in again', value: '30 min' },
      ],
    },
    {
      title: 'Option B: a signed token',
      tag: 'JWT',
      body: [
        'A **JWT** is three parts: a header, a body like `{sub: ana, exp: +15 min}`, and a signature over both made with the server’s key. Any server holding the key can verify it with no lookup.',
        'The catch: a valid token cannot easily be taken back. So access tokens live only **15 minutes**, and a longer refresh token (7 days, kept server-side and revocable) gets new ones.',
      ],
      lines: [9, 11],
      scene: scene({ tone: { app: 'accent', user: 'mint' }, tags: { user: 'JWT', store: 'refresh only' }, tagTone: { store: 'quiet' }, flow: [['app', 'user']], edge: { 'app-store': 'dim' }, packets: [{ id: 'p', from: 'app', to: 'user', t: 0.5, label: 'token' }], extra: [row('jwt', ['hdr', 'body', { v: 'sig', tone: 'accent' }], ['alg', 'claims', 'key'], 'JWT')] }),
      panel: [
        { label: 'access token', sub: 'expires in', value: '15 min', hot: true },
        { label: 'refresh token', sub: 'revocable', value: '7 days' },
        { label: 'per request', sub: 'verify signature', value: '~0.1 ms' },
      ],
    },
    {
      title: 'Log in with a provider',
      tag: 'OIDC',
      body: [
        'With "Sign in with …", the app sends Ana to an **identity provider** (IdP). She logs in there, with its own password and MFA; the app never sees them.',
        'The IdP sends Ana back with a one-time code. The app swaps it, server to server, for an **ID token** (a JWT) and checks its signature, issuer, audience and expiry. Then it starts its own session as usual. This is OAuth 2.0 with OpenID Connect on top.',
      ],
      lines: [4, 8],
      scene: scene({ tone: { idp: 'accent', app: 'blush' }, tags: { idp: 'ID token' }, tagTone: { idp: 'accent' }, flow: [['user', 'idp'], ['app', 'idp']], packets: [{ id: 'p', from: 'app', to: 'idp', t: 0.5, label: 'code' }] }),
      panel: [
        { label: 'passwords', sub: 'seen by the app', value: 0, hot: true },
        { label: 'one-time code', sub: 'valid for', value: '~1 min' },
        { label: 'checks on token', sub: 'sig, iss, aud, exp', value: 4 },
      ],
    },
    {
      title: 'Putting it together',
      tag: 'Result',
      body: [
        'Store only **salted slow hashes**, add a second factor, then hand out proof that is cheap to check: a session (easy to revoke, one lookup) or a short-lived JWT (no lookup, hard to revoke).',
        'The cost is paid once per login (~100 ms of hashing), not on every request (~1 ms or less).',
      ],
      lines: [1, 4, 10],
      scene: scene({ tone: { user: 'mint', db: 'dark', store: 'blush' }, tags: { db: 'salt + hash', store: 'sessions', user: 'logged in' }, extra: [userRow()] }),
      panel: [
        { label: 'login', sub: 'slow hash + MFA', value: '~100 ms', hot: true },
        { label: 'each request', sub: 'session or JWT', value: '≤ 1 ms' },
      ],
    },
  ],
}
