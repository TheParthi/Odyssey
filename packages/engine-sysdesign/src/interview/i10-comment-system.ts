import { c, interviewCredit, l, q, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 20000,
  components: [
    c('client', 'client', 'Readers and commenters', 1, 0),
    c('gw', 'gateway', 'API gateway', 5, 0.1),
    c('svc', 'service', 'Comment service', 60, 2),
    c('cache', 'cache', 'Thread page cache', 8, 0.3, 0.85),
    c('db', 'database', 'Comment database (sharded by post)', 14, 3),
    c('queue', 'queue', 'Comment events', 2, 0.5),
    c('notify', 'service', 'Notification workers', 4, 2),
  ],
  links: [l('client', 'gw'), l('gw', 'svc'), l('svc', 'cache'), l('svc', 'queue', 0.05), l('cache', 'db', 0.15), q('queue', 'notify')],
};

export const i10: InterviewPrompt = {
  id: 'sdi-10',
  source: { label: 'I10', title: 'Design a Comment System' },
  credit: interviewCredit('I10', 'Design a Comment System', [
    { label: 'Ankit Viddya — Design a nested comments system', url: 'https://medium.com/@ankitviddya/design-a-nested-comments-system-189dc195f008' },
    { label: 'Programming Applied AI — Designing a comment system', url: 'https://programmingappliedai.substack.com/p/designing-a-comment-system-for-a' },
  ]),
  statement:
    'Design a comment system that any page of a large content site can embed: readers see threaded (nested) comments sorted by top or newest, can reply, vote, edit and delete, and authors are notified of replies. A few posts get hundreds of thousands of comments.',
  functional: ['Post a comment or a reply to any comment.', 'Load a thread page sorted by top or newest, with nested replies collapsed beyond a depth.', 'Upvote/downvote; edit and delete own comments.', 'Notify the parent author of replies.'],
  nonFunctional: ['First page of a thread in under 200 ms.', 'A new comment visible to its author immediately, to others within seconds.', 'Counts may be approximate.', 'Moderation must remove content quickly everywhere.'],
  clarifying: [
    { question: 'Max nesting depth?', assumption: 'Unlimited in storage; the UI shows 5 levels and a “continue thread” link.' },
    { question: 'Read/write ratio?', assumption: 'About 20 reads per write.' },
    { question: 'Real-time updates?', assumption: 'Polling or a “new comments” banner; no live streaming.' },
  ],
  capacity: {
    input: { users: 17_280_000, requestsPerUserPerDay: 50, peakFactor: 2, bytesPerRequest: 15 },
    expected: { averageRps: 10000, peakRps: 20000 },
    assumptions: ['17.28 M daily users, 50 requests each.', 'Writes ≈ 5% of requests, ~300 B per comment → 5% × 300 B = 15 B stored per request on average.', 'Peak 2×.'],
    derived: ['500 writes/s average → 43.2 M comments/day ≈ 13 GB/day.', 'Thread reads dominate; caching the first page of each hot thread is the main lever.'],
  },
  api: [
    { method: 'GET', path: '/v1/posts/{postId}/comments?sort=top&cursor', purpose: 'Thread page.' },
    { method: 'POST', path: '/v1/posts/{postId}/comments { parentId?, body }', purpose: 'Comment or reply.' },
    { method: 'POST', path: '/v1/comments/{id}/vote { value }', purpose: 'Vote.' },
  ],
  dataModel: [
    { entity: 'comment', fields: ['id', 'post_id', 'parent_id', 'path (materialised, fixed-width 6-character base-36 segments, e.g. 000001.000007)', 'author_id', 'body', 'score', 'created_at', 'deleted'], store: 'Relational database sharded by post_id', why: 'A whole thread lives on one shard; the path orders a subtree with one range scan.' },
    { entity: 'vote', fields: ['comment_id', 'user_id', 'value'], store: 'Key-value store', why: 'One vote per user per comment; counters aggregated asynchronously.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Renders threads, posts comments, shows the author’s own comment optimistically.' },
    { id: 'gw', responsibility: 'Auth, rate limits, routing.' },
    { id: 'svc', responsibility: 'Builds thread pages, validates and writes comments, emits events.' },
    { id: 'cache', responsibility: 'Caches first pages of hot threads per sort order.' },
    { id: 'db', responsibility: 'Stores comments by post with path indexes.' },
    { id: 'queue', responsibility: 'Carries comment and vote events.' },
    { id: 'notify', responsibility: 'Sends reply notifications; updates counters and search.' },
  ],
  deepDives: [
    { topic: 'Tree storage', design: 'Materialised path per comment so a subtree is one ordered range query; parent_id kept for integrity.', tradeoff: 'Paths cost 6 characters per level and cap siblings at 36^6 − 1 ≈ 2.18 billion per parent, far above the few hundred thousand comments on the largest threads (4 decimal digits would stop at 9 999); adjacency lists need recursive queries.' },
    { topic: 'Ranking', design: '“Top” uses a confidence score of up/down votes recomputed asynchronously; replies ranked within their parent.', tradeoff: 'Scores lag votes by seconds; avoids write contention on hot comments.' },
    { topic: 'Hot threads', design: 'Cache first pages per sort; invalidate on write with a short delay to batch bursts.', tradeoff: 'Others may see a new comment a few seconds late.' },
  ],
  flows: [
    { name: 'Post a reply', steps: ['Service validates and computes the child path.', 'Insert into the post’s shard.', 'Emit an event; the author sees the comment immediately.', 'Workers notify the parent author and refresh caches.'] },
    { name: 'Read a thread', steps: ['Service checks the cache for (post, sort, page 1).', 'Miss: range scan by path, assemble the tree to depth 5.', 'Store in cache with a short TTL.'] },
  ],
  scaling: ['Shard by post_id so threads are local.', 'Cache first pages; paginate deep replies lazily.', 'Aggregate votes asynchronously in batches.', 'Isolate viral threads on their own cache keys with request coalescing.'],
  reliability: [
    { failure: 'Notification workers down', handling: 'Events queue up; notifications are late but not lost.' },
    { failure: 'Shard failure', handling: 'Replica promotion; only threads on that shard are affected.' },
    { failure: 'Duplicate submit', handling: 'Idempotency key on POST.' },
  ],
  security: ['Spam and abuse filtering before publish; shadow-hold suspicious comments.', 'Escape output to prevent script injection.', 'Moderation deletes propagate via cache invalidation.'],
  tradeoffs: [
    { decision: 'Tree model', chose: 'Materialised path', gaveUp: 'Simple adjacency list.' },
    { decision: 'Vote counts', chose: 'Asynchronous aggregation', gaveUp: 'Exact real-time counts.' },
  ],
  alternatives: [
    { name: 'Document per thread', tradeoff: 'One read per page; huge documents and write contention on viral threads.' },
    { name: 'Closure table', tradeoff: 'Flexible ancestor queries; many rows per comment.' },
  ],
  evolution: [
    { change: 'Live comments for events', response: 'Push new comments over WebSockets from the event stream.' },
    { change: 'Multiple sites as tenants', response: 'Tenant id in keys; per-tenant moderation rules.' },
  ],
  rubric: [
    { dimension: 'Tree modelling', weak: 'Recursive N+1 queries.', solid: 'Parent ids with limits.', strong: 'Path or closure model with costs compared.' },
    { dimension: 'Read path', weak: 'No caching.', solid: 'Caching.', strong: 'Per-sort caching, pagination, hot-thread handling.' },
    { dimension: 'Writes', weak: 'Synchronous everything.', solid: 'Queue for side effects.', strong: 'Async votes, idempotency, notifications.' },
    { dimension: 'Moderation', weak: 'Ignored.', solid: 'Delete endpoint.', strong: 'Filtering, holds, cache-aware deletes.' },
  ],
  experiments: [
    { name: 'Viral thread misses the cache', what: 'Cache hit rate falls to 50%.', design: vary(architecture, { components: { cache: { hitRate: 0.5 } }, links: [l('client', 'gw'), l('gw', 'svc'), l('svc', 'cache'), l('svc', 'queue', 0.05), l('cache', 'db', 0.5), l('queue', 'notify')] }), expect: { bottleneck: 'db', saturated: true }, lesson: 'The database was sized for an 85% hit rate; request coalescing on hot keys protects it.' },
    { name: 'Notifications fan out to followers too', what: 'Each event takes 10 ms of work.', design: vary(architecture, { components: { notify: { serviceMs: 10 } } }), expect: { bottleneck: 'notify', saturated: true }, lesson: 'The queue keeps the write path fast, but its consumers must be sized for the real work per event.' },
  ],
  exercises: [
    { task: 'Give the path of the 3rd reply to the comment with path 000004.000012.', hint: 'Append a fixed-width 6-character child index.', check: '000004.000012.000003' },
    { task: 'Why shard by post_id rather than comment id?', hint: 'Think about the read query.', check: 'A thread read hits one shard instead of all of them.' },
  ],
};
