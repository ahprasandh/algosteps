// The full course outline. A topic becomes a real lesson once it has an entry in src/lessons/index.js.
const t = (slug, title) => ({ slug, title })

const dsa = [
  { num: '01', title: 'Foundations', topics: [
    t('big-o', 'Big-O Notation'), t('memory', 'Memory & Pointers'), t('recursion', 'Recursion'),
    t('divide-and-conquer', 'Divide & Conquer'),
  ] },
  { num: '02', title: 'Arrays & Strings', topics: [
    t('arrays', 'Arrays'), t('dynamic-arrays', 'Dynamic Arrays'), t('two-pointers', 'Two Pointers'),
    t('sliding-window', 'Sliding Window'), t('prefix-sums', 'Prefix Sums'), t('maximum-subarray', 'Maximum Subarray'),
    t('merge-intervals', 'Merge Intervals'), t('pattern-matching', 'Pattern Matching'), t('kmp', 'KMP Search'),
    t('matrices', '2D Arrays'),
  ] },
  { num: '03', title: 'Linked Lists', topics: [
    t('linked-lists', 'Singly Linked Lists'), t('doubly-linked-lists', 'Doubly Linked Lists'),
    t('fast-slow', 'Fast & Slow Pointers'), t('reversing-a-list', 'Reversing a List'),
    t('merge-sorted-lists', 'Merging Sorted Lists'), t('lru-cache', 'LRU Cache'),
  ] },
  { num: '04', title: 'Stacks & Queues', topics: [
    t('stacks', 'Stacks'), t('balanced-brackets', 'Balanced Brackets'), t('queues', 'Queues'),
    t('circular-buffer', 'Circular Buffer'), t('deques', 'Deques'), t('monotonic-stack', 'Monotonic Stack'),
    t('monotonic-queue', 'Monotonic Queue'),
  ] },
  { num: '05', title: 'Hashing', topics: [
    t('hash-tables', 'Hash Tables'), t('collision-handling', 'Collision Handling'),
    t('resizing', 'Resizing & Rehashing'), t('sets-and-maps', 'Sets & Maps'), t('bloom-filters', 'Bloom Filters'),
  ] },
  { num: '06', title: 'Trees', topics: [
    t('binary-trees', 'Binary Trees'), t('tree-traversals', 'Tree Traversals'),
    t('lowest-common-ancestor', 'Lowest Common Ancestor'), t('binary-search-trees', 'Binary Search Trees'),
    t('bst-deletion', 'BST Deletion'), t('balanced-trees', 'Balanced Trees'), t('tries', 'Tries'),
    t('segment-trees', 'Segment Trees'),
  ] },
  { num: '07', title: 'Heaps', topics: [
    t('binary-heaps', 'Binary Heaps'), t('building-a-heap', 'Building a Heap'), t('priority-queues', 'Priority Queues'),
    t('top-k', 'Top-K Problems'), t('median-of-a-stream', 'Median of a Stream'), t('heap-sort', 'Heap Sort'),
  ] },
  { num: '08', title: 'Graphs', topics: [
    t('graph-representation', 'Graph Representation'), t('breadth-first-search', 'Breadth-First Search'),
    t('depth-first-search', 'Depth-First Search'), t('connected-components', 'Connected Components'),
    t('cycle-detection', 'Cycle Detection'), t('topological-sort', 'Topological Sort'),
    t('strongly-connected-components', 'Strongly Connected Components'), t('shortest-paths', 'Shortest Paths'),
    t('bellman-ford', 'Bellman–Ford'), t('floyd-warshall', 'Floyd–Warshall'), t('union-find', 'Union-Find'),
    t('minimum-spanning-trees', 'Minimum Spanning Trees'), t('prims-algorithm', 'Prim’s Algorithm'),
  ] },
  { num: '09', title: 'Sorting & Searching', topics: [
    t('binary-search', 'Binary Search'), t('binary-search-on-answer', 'Binary Search on the Answer'),
    t('simple-sorts', 'Simple Sorts'), t('merge-sort', 'Merge Sort'), t('quick-sort', 'Quick Sort'),
    t('quickselect', 'Quickselect'), t('counting-radix-sort', 'Counting & Radix Sort'),
    t('stability-and-limits', 'Stability & the Sorting Limit'),
  ] },
  { num: '10', title: 'Greedy Algorithms', topics: [
    t('interval-scheduling', 'Interval Scheduling'), t('huffman-coding', 'Huffman Coding'),
    t('when-greedy-fails', 'When Greedy Fails'),
  ] },
  { num: '11', title: 'Backtracking', topics: [
    t('subsets', 'Subsets'), t('permutations', 'Permutations'), t('n-queens', 'N-Queens'), t('maze', 'Solving a Maze'),
  ] },
  { num: '12', title: 'Dynamic Programming', topics: [
    t('memoization', 'Memoization'), t('tabulation', 'Tabulation'), t('grid-paths', 'Grid Paths'),
    t('knapsack', 'Knapsack'), t('coin-change', 'Coin Change'),
    t('longest-increasing-subsequence', 'Longest Increasing Subsequence'), t('sequences', 'Sequences'),
    t('edit-distance', 'Edit Distance'),
  ] },
  { num: '13', title: 'Bit Manipulation', topics: [
    t('bits-and-masks', 'Bits & Masks'), t('bit-tricks', 'Bit Tricks'), t('bitsets', 'Bitsets'),
  ] },
  { num: '14', title: 'Complexity', topics: [t('p-vs-np', 'P vs NP')] },
]

const sd = [
  { num: '01', title: 'Foundations', topics: [
    t('request-lifecycle', 'How a Request Travels'), t('latency-throughput', 'Latency & Throughput'), t('napkin-math', 'Napkin Math'),
  ] },
  { num: '02', title: 'Scaling Out', topics: [
    t('vertical-horizontal', 'Vertical vs Horizontal'), t('load-balancing', 'Load Balancing'), t('stateless-services', 'Stateless Services'),
    t('caching', 'Caching'), t('cdn', 'Content Delivery'),
  ] },
  { num: '03', title: 'Data', topics: [
    t('sql-nosql', 'SQL vs NoSQL'), t('db-indexes', 'Indexes'), t('storage-engines', 'Storage Engines'), t('replication', 'Replication'),
    t('sharding', 'Sharding'), t('consistent-hashing', 'Consistent Hashing'), t('unique-ids', 'Unique IDs at Scale'),
  ] },
  { num: '04', title: 'Distributed Systems', topics: [
    t('cap-consistency', 'CAP & Consistency'), t('consensus', 'Consensus & Leaders'), t('transactions', 'Transactions & Isolation'),
  ] },
  { num: '05', title: 'Communication', topics: [
    t('files-media', 'Files & Media'), t('api-styles', 'REST, RPC & GraphQL'), t('message-queues', 'Message Queues'),
    t('pub-sub', 'Pub/Sub & Events'), t('realtime', 'Real-time Updates'),
  ] },
  { num: '06', title: 'Reliability', topics: [
    t('redundancy-failover', 'Redundancy & Failover'), t('rate-limiting', 'Rate Limiting'), t('timeouts-retries', 'Timeouts & Retries'),
    t('observability', 'Observability'),
  ] },
  { num: '07', title: 'Architecture', topics: [
    t('microservices', 'Monolith vs Microservices'), t('service-discovery', 'Service Discovery'), t('sagas', 'Sagas & Distributed Tx'),
    t('batch-stream', 'Batch & Stream Processing'),
  ] },
  { num: '08', title: 'Security', topics: [
    t('authentication', 'Authentication'), t('authorization', 'Authorization'), t('encryption-secrets', 'Encryption & Secrets'),
  ] },
  { num: '09', title: 'Shipping', topics: [t('testing', 'Testing'), t('ci-cd', 'CI/CD & Deployments')] },
  { num: '10', title: 'Case Studies', topics: [
    t('hld-lld', 'HLD & LLD'), t('design-url-shortener', 'Design a URL Shortener'), t('design-news-feed', 'Design a News Feed'),
    t('design-chat', 'Design a Chat System'),
  ] },
]

export const tracks = [
  { id: 'dsa', title: 'Algorithms', short: 'DSA', categories: dsa },
  { id: 'sd', title: 'System Design', short: 'Systems', categories: sd },
]
tracks.forEach((tr) => tr.categories.forEach((c) => { c.track = tr; c.key = `${tr.id}-${c.num}` }))
export const categories = tracks.flatMap((tr) => tr.categories)

export const allTopics = categories.flatMap((c) => c.topics.map((topic, index) => ({ ...topic, category: c, index })))

export function findTopic(slug) {
  const i = allTopics.findIndex((x) => x.slug === slug)
  if (i < 0) return null
  return { topic: allTopics[i], category: allTopics[i].category, index: allTopics[i].index, flatIndex: i }
}

export const nextTopic = (slug) => {
  const i = allTopics.findIndex((x) => x.slug === slug)
  return i >= 0 ? allTopics[i + 1] || null : null
}
