// REST vs RPC vs GraphQL: one order screen fetched three ways.
const N = {
  phone: { id: 'phone', x: -290, y: 40, label: 'phone', size: 46 },
  api: { id: 'api', x: -70, y: 40, label: 'api', size: 50, h: 24 },
  orders: { id: 'orders', x: 150, y: -80, label: 'orders', size: 54 },
  users: { id: 'users', x: 190, y: 40, label: 'users', size: 50 },
  items: { id: 'items', x: 150, y: 160, label: 'items', size: 50 },
}
const EDGES = [['phone', 'api'], ['api', 'orders'], ['api', 'users'], ['api', 'items']]
const BACK = [['api', 'orders'], ['api', 'users'], ['api', 'items']]

// The fields of the response that reach the phone. Mint = used by the screen.
const fields = (cells, title) => ({ type: 'array', id: 'fields', at: [-400, 150], cells, title, index: false, cell: 36 })
const USER_FIELDS = ['id', { v: 'name', tone: 'mint' }, 'mail', 'addr', 'tel', 'dob', '+24']

const scene = ({ hot = [], dim = [], mint = [], tags = {}, tagTones = {}, flow = [], edgeTones = {}, packets = [], extra = [] } = {}) => [{
  type: 'graph', id: 'sys',
  nodes: Object.keys(N).map((k) => ({
    ...N[k],
    tone: hot.includes(k) ? 'accent' : mint.includes(k) ? 'mint' : dim.includes(k) ? 'dim' : 'stone',
    tag: tags[k], tagTone: tagTones[k],
  })),
  edges: EDGES.map(([a, b]) => {
    const f = flow.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
    const t = edgeTones[`${a}-${b}`]
    return { from: a, to: b, tone: f ? 'accent' : t ?? (dim.includes(a) || dim.includes(b) ? 'dim' : undefined), flow: f ? (f[0] === a ? true : 'back') : undefined }
  }),
  packets,
}, ...extra]

export default {
  panelTitle: 'Order screen',
  code: [
    '// one screen: order 42, its customer, its items',
    'REST:     GET /orders/42',
    '          GET /users/7',
    '          GET /orders/42/items',
    'RPC:      getOrderSummary(orderId: 42)',
    'GraphQL:  POST /graphql',
    '          { order(id: 42) {',
    '              total',
    '              customer { name }',
    '              items { name } } }',
  ],
  steps: [
    {
      title: 'One screen, three styles',
      tag: 'Concept',
      body: [
        'A phone app opens **order 42**. The screen needs three things: the order total, the customer\'s name and the names of the items.',
        'That data lives in three services behind one `api` server. How the phone asks for it is the API style: REST, RPC or GraphQL. Each one shapes how many trips and bytes the screen costs.',
      ],
      picture: 'A fixed menu (REST), phoning the kitchen with a named request (RPC), or filling in an order form with exactly what you want (GraphQL).',
      lines: [1],
      scene: scene({ hot: ['phone'], tags: { orders: 'total', users: 'name', items: 'names' } }),
      panel: [
        { label: 'needs', sub: 'total, customer, items', value: '3 things', hot: true },
        { label: 'mobile trip', sub: 'one round trip', value: '~100 ms' },
      ],
    },
    {
      title: 'REST: nouns and verbs',
      tag: 'REST',
      body: [
        '**REST** treats data as resources with URLs: `/orders/42`, `/users/7`. The HTTP method says what to do with it: `GET` reads, `POST` creates, `PUT`/`PATCH` updates, `DELETE` removes.',
        'Because a `GET` of one URL always means the same thing, browsers, CDNs and proxies can cache it. That is REST\'s big strength.',
      ],
      lines: [2],
      scene: scene({ hot: ['orders'], flow: [['phone', 'api'], ['api', 'orders']], packets: [{ id: 'q', from: 'phone', to: 'api', t: 0.5, label: 'GET /orders/42' }] }),
      panel: [
        { label: 'GET', sub: 'read', value: '/orders/42', hot: true },
        { label: 'POST', sub: 'create', value: '/orders' },
        { label: 'PATCH', sub: 'update part', value: '/orders/42' },
        { label: 'DELETE', sub: 'remove', value: '/orders/42' },
      ],
    },
    {
      title: 'Too many trips',
      tag: 'Under-fetch',
      body: [
        'One resource is not enough for the screen. The phone needs `/orders/42`, then `/users/7` (the id comes from the order), then `/orders/42/items`.',
        'That is **under-fetching**: 3 round trips at ~100 ms each on a mobile network, so ~300 ms before the screen can draw.',
      ],
      lines: [2, 3, 4],
      scene: scene({
        hot: ['orders', 'users', 'items'],
        flow: [['phone', 'api'], ['api', 'orders'], ['api', 'users'], ['api', 'items']],
        tags: { orders: '1', users: '2', items: '3' }, tagTones: { orders: 'accent', users: 'accent', items: 'accent' },
      }),
      panel: [
        { label: 'requests', sub: 'one per resource', value: 3, hot: true },
        { label: 'wait', sub: '3 × 100 ms', value: '~300 ms', hot: true },
      ],
    },
    {
      title: 'Too many bytes',
      tag: 'Over-fetch',
      body: [
        '`/users/7` returns the whole user: about 30 fields such as email, address and phone. The screen shows only `name`.',
        'That is **over-fetching**. Across the 3 responses the phone downloads ~12 KB and uses ~1 KB. On a slow connection, the extra bytes cost time and battery.',
      ],
      lines: [3],
      scene: scene({ hot: ['users'], flow: [['users', 'api'], ['api', 'phone']], packets: [{ id: 'q', from: 'api', to: 'phone', t: 0.5, label: '30 fields' }], extra: [fields(USER_FIELDS, 'users/7')] }),
      panel: [
        { label: 'fields', sub: 'sent / used', value: '30 / 1', hot: true },
        { label: 'bytes', sub: 'downloaded / used', value: '12 / 1 KB' },
      ],
    },
    {
      title: 'RPC: call a function',
      tag: 'RPC',
      body: [
        '**RPC** (remote procedure call) names an action instead of a resource: the phone calls `getOrderSummary(42)` and the server returns exactly what that screen needs.',
        'One round trip, ~100 ms. The `api` server gathers the 3 pieces inside the data centre, where each hop takes ~1 ms.',
      ],
      lines: [5],
      scene: scene({
        hot: ['api'], flow: [['phone', 'api'], ...BACK],
        packets: [{ id: 'q', from: 'phone', to: 'api', t: 0.5, label: 'getOrderSummary(42)' }],
        extra: [fields([{ v: 'tot', tone: 'mint' }, { v: 'name', tone: 'mint' }, { v: 'item', tone: 'mint' }], 'summary')],
      }),
      panel: [
        { label: 'requests', sub: 'one call', value: 1, hot: true },
        { label: 'wait', sub: '1 trip + 3 × 1 ms', value: '~103 ms', hot: true },
        { label: 'bytes', sub: 'all used', value: '~1 KB' },
      ],
    },
    {
      title: 'gRPC between services',
      tag: 'gRPC',
      body: [
        '**gRPC** is the popular RPC framework. A shared contract file defines each function and message; data travels as compact binary (protobuf) over long-lived HTTP/2 connections.',
        'It shines for service-to-service calls like `api → orders`. The catch: every new screen tends to want a new function, so the API grows sideways, and browsers need a proxy to speak it.',
      ],
      lines: [5],
      scene: scene({
        hot: ['orders', 'users', 'items'], dim: ['phone'], flow: BACK,
        tags: { orders: 'gRPC', users: 'gRPC', items: 'gRPC' },
      }),
      panel: [
        { label: 'format', sub: 'binary, typed', value: 'protobuf', hot: true },
        { label: 'transport', sub: 'reused connections', value: 'HTTP/2' },
        { label: 'hop', sub: 'inside data centre', value: '~1 ms' },
      ],
    },
    {
      title: 'GraphQL: ask for fields',
      tag: 'GraphQL',
      body: [
        '**GraphQL** has one endpoint, `POST /graphql`. The client sends a query listing exactly the fields it wants, nested: the order\'s `total`, its `customer { name }`, its `items { name }`.',
        'One round trip, ~1 KB back, nothing wasted. A different screen just writes a different query; the server does not change.',
      ],
      lines: [6, 7, 8, 9, 10],
      scene: scene({
        hot: ['api'], flow: [['phone', 'api'], ...BACK],
        packets: [{ id: 'q', from: 'phone', to: 'api', t: 0.5, label: 'POST /graphql' }],
        extra: [fields([{ v: 'tot', tone: 'mint' }, { v: 'name', tone: 'mint' }, { v: 'item', tone: 'mint' }], 'query')],
      }),
      panel: [
        { label: 'requests', sub: 'one query', value: 1, hot: true },
        { label: 'bytes', sub: 'exactly the fields', value: '~1 KB', hot: true },
        { label: 'endpoints', sub: 'for every screen', value: 1 },
      ],
    },
    {
      title: 'GraphQL has a bill',
      tag: 'Trade-off',
      body: [
        'Flexibility moves work to the server. Each field has a **resolver**; a query for 50 orders with their customers can fire 1 + 50 lookups (the N+1 problem) unless resolvers batch them.',
        'Everything is a `POST` to one URL, so plain HTTP caching no longer works, and clients can send very deep, costly queries. Servers add batching, query cost limits and their own caches.',
      ],
      lines: [7, 8, 9, 10],
      scene: scene({
        hot: ['api', 'users'], flow: [['api', 'users']],
        tags: { api: 'resolvers', users: '1 + 50' }, tagTones: { users: 'accent' },
      }),
      panel: [
        { label: 'lookups', sub: '50 orders, no batching', value: '51', hot: true },
        { label: 'lookups', sub: 'with batching', value: '2' },
        { label: 'HTTP cache', sub: 'all POST, one URL', value: 'lost' },
      ],
    },
    {
      title: 'Pick by use case',
      tag: 'Result',
      body: [
        'Public APIs and simple CRUD: **REST**, easy to cache and understand. Fast internal calls between services: **gRPC**. Many clients with different screens over related data: **GraphQL**.',
        'Many systems mix them: GraphQL or REST at the edge for apps, gRPC behind it. For this order screen that means 1 trip (~100 ms) instead of 3 (~300 ms).',
      ],
      lines: [2, 5, 6],
      scene: scene({
        mint: ['phone'],
        tags: { phone: 'REST / GraphQL', orders: 'gRPC', users: 'gRPC', items: 'gRPC' }, tagTones: { phone: 'accent' },
      }),
      panel: [
        { label: 'REST', sub: 'public, cacheable', value: 'edge', hot: true },
        { label: 'gRPC', sub: 'service to service', value: 'inside' },
        { label: 'GraphQL', sub: 'many screens', value: 'edge' },
      ],
    },
  ],
}
