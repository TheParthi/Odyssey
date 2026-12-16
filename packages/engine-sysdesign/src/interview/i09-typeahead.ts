import { c, interviewCredit, l, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 50000,
  components: [
    c('client', 'client', 'Search boxes (debounced keystrokes)', 1, 0),
    c('gw', 'gateway', 'Edge gateway', 10, 0.1),
    c('cache', 'cache', 'Prefix result cache', 25, 0.2, 0.9),
    c('trie', 'service', 'Suggestion servers (in-memory trie)', 25, 2),
  ],
  links: [l('client', 'gw'), l('gw', 'cache'), l('cache', 'trie', 0.1)],
};

export const i09: InterviewPrompt = {
  id: 'sdi-09',
  source: { label: 'I9', title: 'Design Typeahead System' },
  credit: interviewCredit('I9', 'Design Typeahead System', [
    { label: 'techinterview.org — typeahead', url: 'https://www.techinterview.org/post/3233465933/system-design-typeahead/' },
    { label: 'spawn08 — search autocomplete', url: 'https://spawn08.github.io/system-design-interview/software_system_design/search_autocomplete' },
    { label: 'torontostudygroup — study notes ch. 13', url: 'https://torontostudygroup.github.io/study-notes/notes/system-design-interview/ch13' },
  ]),
  statement:
    'Design search autocomplete: as a user types, show the top 5–10 completions for the current prefix, ranked by popularity (and freshness), within the time between two keystrokes.',
  functional: ['Return top-k suggestions for a prefix.', 'Rank by popularity, with trending queries rising quickly.', 'Filter offensive or blocked suggestions.', 'Support multiple languages / regions.'],
  nonFunctional: ['p99 under 50 ms end to end.', 'Very high read rate; writes are offline aggregation.', 'Suggestions may lag new trends by minutes.', 'Highly available; returning nothing is acceptable degradation.'],
  clarifying: [
    { question: 'Personalised?', assumption: 'No; global per region.' },
    { question: 'Freshness?', assumption: 'Rebuilt every 10–15 minutes from query logs.' },
    { question: 'Spell correction?', assumption: 'Out of scope.' },
  ],
  capacity: {
    input: { users: 54_000_000, requestsPerUserPerDay: 40, peakFactor: 2, bytesPerRequest: 50 },
    expected: { averageRps: 25000, peakRps: 50000 },
    assumptions: ['54 M daily searchers, 40 suggestion requests each after debouncing.', 'Peak 2×.', '~50 B of query log per request.'],
    derived: ['108 GB/day of logs feed the offline builder.', 'Top 10 M queries × ~30 B ≈ 300 MB per trie — fits in RAM on every server.'],
  },
  api: [
    { method: 'GET', path: '/v1/suggest?q=prefix&region=IN&k=8', purpose: 'Suggestions for a prefix.' },
    { method: 'internal', path: 'publish(trieSnapshot)', purpose: 'Builder ships a new trie version to servers.' },
  ],
  dataModel: [
    { entity: 'query_count', fields: ['query', 'region', 'window', 'count'], store: 'Batch/stream aggregation output', why: 'Input to the trie builder.' },
    { entity: 'trie snapshot', fields: ['version', 'nodes with top-k lists per prefix'], store: 'Object storage, loaded into memory', why: 'Immutable, versioned, fast to swap.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Debounces keystrokes (~100 ms) and cancels stale requests.' },
    { id: 'gw', responsibility: 'Routes to the nearest region; terminates TLS.' },
    { id: 'cache', responsibility: 'Caches responses per (prefix, region); short prefixes nearly always hit.' },
    { id: 'trie', responsibility: 'Serves prefixes from an in-memory trie with precomputed top-k at each node.' },
  ],
  deepDives: [
    { topic: 'Top-k at every node', design: 'Store the top k completions at each trie node so a lookup is O(prefix length).', tradeoff: 'More memory; updates require rebuilding the lists.' },
    { topic: 'Freshness', design: 'Offline rebuild every 15 min from windowed counts with time decay; a small real-time overlay for trending queries.', tradeoff: 'Overlay adds complexity but catches breaking news.' },
    { topic: 'Sharding', design: 'Replicate the whole trie per server (it fits); shard by prefix range only when it does not.', tradeoff: 'Replication is simplest; prefix sharding creates hot shards (e.g. "a").' },
  ],
  flows: [
    { name: 'Suggest', steps: ['Client sends the debounced prefix.', 'Edge checks the prefix cache.', 'Miss: a trie server walks the prefix and returns the stored top-k.', 'Response cached with a short TTL.'] },
    { name: 'Rebuild', steps: ['Query logs aggregate into counts per window.', 'Builder creates a new trie with top-k lists and filters blocked terms.', 'Servers download and atomically swap to the new version.'] },
  ],
  scaling: ['Replicate trie servers; each holds a full copy.', 'Cache at the edge/CDN for the shortest prefixes.', 'Client-side debouncing and caching cut requests by several times.'],
  reliability: [
    { failure: 'Bad trie build (e.g. empty)', handling: 'Validate size and sample queries before publishing; keep the previous version to roll back.' },
    { failure: 'Trie server down', handling: 'Load balancer routes around it; others have the same data.' },
    { failure: 'Aggregation pipeline late', handling: 'Keep serving the last trie; suggestions just get staler.' },
  ],
  security: ['Filter offensive and legally blocked suggestions in the builder.', 'Do not surface rare queries that may contain personal data (minimum count threshold).'],
  tradeoffs: [
    { decision: 'Freshness', chose: 'Periodic rebuild + trending overlay', gaveUp: 'Per-query live updates.' },
    { decision: 'Distribution', chose: 'Full replica per server', gaveUp: 'Prefix sharding.' },
  ],
  alternatives: [
    { name: 'Search engine prefix queries', tradeoff: 'No custom structure; slower and costlier per keystroke.' },
    { name: 'Sorted array + binary search for prefix range', tradeoff: 'Compact; needs a top-k scan of the range.' },
  ],
  evolution: [
    { change: 'Personalised suggestions', response: 'Blend global top-k with the user’s recent queries on the client or in a re-ranker.' },
    { change: 'Typos', response: 'Add fuzzy matching on edit distance for longer prefixes.' },
  ],
  rubric: [
    { dimension: 'Data structure', weak: 'SQL LIKE queries.', solid: 'Trie.', strong: 'Precomputed top-k per node and its memory cost.' },
    { dimension: 'Latency', weak: 'Ignores keystroke rate.', solid: 'Caching.', strong: 'Debouncing, edge caching, budget per keystroke.' },
    { dimension: 'Freshness', weak: 'Never updates.', solid: 'Periodic rebuild.', strong: 'Time decay and trending overlay with safe swaps.' },
    { dimension: 'Safety', weak: 'None.', solid: 'Blocklist.', strong: 'Thresholds to avoid leaking rare personal queries.' },
  ],
  experiments: [
    { name: 'Breaking news: cache hit rate 50%', what: 'New prefixes miss the cache.', design: vary(architecture, { components: { cache: { hitRate: 0.5 } }, links: [l('client', 'gw'), l('gw', 'cache'), l('cache', 'trie', 0.5)] }), expect: { bottleneck: 'trie', saturated: true }, lesson: 'Trie servers were sized for a 90% hit rate; add replicas or a longer cache TTL.' },
    { name: 'Client stops debouncing', what: 'Every keystroke is a request: arrival ×3.', design: vary(architecture, { arrivalRate: 150000 }), expect: { bottleneck: 'gw', saturated: true }, lesson: 'The cheapest optimisation is on the client: one change triples load everywhere.' },
  ],
  exercises: [
    { task: 'Memory for top-8 lists at 30 M trie nodes with 8-byte pointers.', hint: 'Nodes × k × pointer size.', check: '30 M × 8 × 8 B ≈ 1.9 GB.' },
    { task: 'Why is prefix-range sharding prone to hot spots?', hint: 'Think about the first letter.', check: 'Short, common prefixes ("a", "th") get far more traffic than others.' },
  ],
};
