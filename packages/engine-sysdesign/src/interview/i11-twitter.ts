import { c, interviewCredit, l, q, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 100000,
  components: [
    c('client', 'client', 'Apps and web', 1, 0),
    c('gw', 'gateway', 'API gateway', 20, 0.1),
    c('timeline', 'service', 'Timeline service', 200, 1.5),
    c('cache', 'cache', 'Home timeline cache (lists of tweet ids)', 50, 0.4, 0.95),
    c('queue', 'queue', 'Tweet events', 4, 0.5),
    c('fanout', 'service', 'Fan-out workers', 40, 5),
    c('tweets', 'database', 'Tweet store', 30, 2),
  ],
  links: [l('client', 'gw'), l('gw', 'timeline'), l('timeline', 'cache', 0.95), l('timeline', 'queue', 0.05), l('cache', 'tweets', 0.05), q('queue', 'fanout'), l('fanout', 'tweets')],
};

export const i11: InterviewPrompt = {
  id: 'sdi-11',
  source: { label: 'I11', title: 'Design Twitter' },
  credit: interviewCredit('I11', 'Design Twitter', [
    { label: 'System Design Primer — Twitter timeline and search', url: 'https://github.com/donnemartin/system-design-primer/blob/master/solutions/system_design/twitter/README.md' },
    { label: 'Karan Pratap Singh — System design: Twitter', url: 'https://dev.to/karanpratapsingh/system-design-twitter-865' },
  ]),
  statement:
    'Design a microblogging service: users post short messages, follow others, and open a home timeline of recent posts from everyone they follow. Most users follow a few hundred accounts; a few accounts have tens of millions of followers.',
  functional: ['Post a tweet (text, optional media).', 'Follow and unfollow.', 'Read the home timeline (followed accounts, newest first).', 'Read a user’s own timeline; like and retweet.'],
  nonFunctional: ['Home timeline p99 under 200 ms.', 'A new tweet appears in followers’ timelines within a few seconds.', 'Read-heavy: ~20 reads per write.', 'Highly available; eventual consistency is fine.'],
  clarifying: [
    { question: 'Ranked or chronological?', assumption: 'Chronological; ranking is an extension.' },
    { question: 'Celebrity accounts?', assumption: 'Yes — some have 50 M+ followers.' },
    { question: 'Search and trends?', assumption: 'Out of scope.' },
  ],
  capacity: {
    input: { users: 216_000_000, requestsPerUserPerDay: 20, peakFactor: 2, bytesPerRequest: 15 },
    expected: { averageRps: 50000, peakRps: 100000 },
    assumptions: ['216 M daily users, 20 timeline-related requests each.', 'Writes ≈ 5% → 2 500 tweets/s average.', '~300 B per tweet row; media stored separately → 5% × 300 B = 15 B stored per request on average.'],
    derived: ['216 M tweets/day ≈ 65 GB/day of tweet rows.', 'Fan-out on write: 2 500 tweets/s × ~200 followers ≈ 500 000 timeline inserts/s.'],
  },
  api: [
    { method: 'POST', path: '/v1/tweets { text, mediaIds? }', purpose: 'Post.' },
    { method: 'GET', path: '/v1/timeline/home?cursor', purpose: 'Home timeline page.' },
    { method: 'POST', path: '/v1/follows/{userId}', purpose: 'Follow.' },
  ],
  dataModel: [
    { entity: 'tweet', fields: ['tweet_id (time-ordered)', 'author_id', 'text', 'media', 'created_at'], store: 'Wide-column store sharded by tweet_id', why: 'High write rate, fetched by id.' },
    { entity: 'follow', fields: ['follower_id', 'followee_id'], store: 'Graph/adjacency tables in both directions', why: 'Fan-out needs followers; reads need followees.' },
    { entity: 'home_timeline', fields: ['user_id → list of last ~800 tweet ids'], store: 'In-memory cache', why: 'Timeline read is one list fetch plus a batch get.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Requests timelines and posts tweets.' },
    { id: 'gw', responsibility: 'Auth, rate limits, routing.' },
    { id: 'timeline', responsibility: 'Reads cached timelines, merges celebrity tweets at read time, hydrates tweet ids.' },
    { id: 'cache', responsibility: 'Holds each active user’s home timeline as a list of ids.' },
    { id: 'queue', responsibility: 'Decouples posting from fan-out.' },
    { id: 'fanout', responsibility: 'Pushes new tweet ids into followers’ cached timelines (non-celebrities only).' },
    { id: 'tweets', responsibility: 'Stores tweets; serves hydration and cache misses.' },
  ],
  deepDives: [
    { topic: 'Fan-out on write vs read', design: 'Hybrid: push for normal accounts, pull for accounts above ~100 k followers and merge at read time.', tradeoff: 'Push makes reads cheap but celebrity writes explosive; pull makes reads heavier.' },
    { topic: 'Ids', design: 'Time-ordered 64-bit ids (timestamp + worker + sequence) so sorting by id is sorting by time.', tradeoff: 'Requires roughly synchronised clocks.' },
    { topic: 'Inactive users', design: 'Do not maintain timelines for users inactive 30+ days; rebuild on return.', tradeoff: 'First load after a long absence is slow.' },
  ],
  flows: [
    { name: 'Post', steps: ['Write the tweet row.', 'Publish an event.', 'Fan-out workers fetch followers and prepend the id to each cached timeline.'] },
    { name: 'Home timeline', steps: ['Read the cached id list.', 'Merge recent tweets from followed celebrities.', 'Batch-get tweet bodies and return a page.'] },
  ],
  scaling: ['Shard tweets by id; shard follows by user.', 'Timeline cache partitioned by user id with replicas.', 'Celebrity pull path to cap fan-out.', 'Media via object storage + CDN.'],
  reliability: [
    { failure: 'Fan-out backlog', handling: 'Timelines lag; the queue absorbs and workers catch up.' },
    { failure: 'Timeline cache node lost', handling: 'Rebuild affected timelines from the follow graph and tweet store on demand.' },
    { failure: 'Duplicate fan-out after retry', handling: 'Idempotent insert of the same id into a list.' },
  ],
  security: ['Spam and bot detection on posting and following.', 'Respect blocks and protected accounts during fan-out and reads.'],
  tradeoffs: [
    { decision: 'Fan-out model', chose: 'Hybrid push/pull', gaveUp: 'One simple path.' },
    { decision: 'Consistency', chose: 'Eventual timeline updates', gaveUp: 'Instant visibility everywhere.' },
  ],
  alternatives: [
    { name: 'Pure fan-out on read', tradeoff: 'No write amplification; every timeline read queries hundreds of authors.' },
    { name: 'Pure fan-out on write', tradeoff: 'Fastest reads; celebrity tweets cause millions of writes.' },
  ],
  evolution: [
    { change: 'Ranked timeline', response: 'Candidate generation from the cached list + a ranking service.' },
    { change: 'Search', response: 'Stream tweets into an inverted index by term and time.' },
  ],
  rubric: [
    { dimension: 'Timeline design', weak: 'Join on every read.', solid: 'Fan-out on write.', strong: 'Hybrid with celebrity threshold and its numbers.' },
    { dimension: 'Capacity', weak: 'None.', solid: 'QPS.', strong: 'Write amplification from fan-out quantified.' },
    { dimension: 'Data model', weak: 'One table.', solid: 'Tweets, follows, timelines.', strong: 'Time-ordered ids and sharding keys justified.' },
    { dimension: 'Failure', weak: 'Ignored.', solid: 'Queues.', strong: 'Backlog behaviour, rebuilds, idempotency.' },
  ],
  experiments: [
    { name: 'No celebrity threshold', what: 'Fan-out work per tweet rises 10×.', design: vary(architecture, { components: { fanout: { serviceMs: 50 } } }), expect: { bottleneck: 'fanout', saturated: true }, lesson: 'Pure push collapses under large accounts; the threshold is not optional.' },
    { name: 'Cold timeline cache', what: 'Half of timeline reads miss after a cache restart.', design: vary(architecture, { components: { cache: { hitRate: 0.5 } }, links: [l('client', 'gw'), l('gw', 'timeline'), l('timeline', 'cache', 0.95), l('timeline', 'queue', 0.05), l('cache', 'tweets', 0.5), q('queue', 'fanout'), l('fanout', 'tweets')] }), expect: { bottleneck: 'tweets', saturated: true }, lesson: 'Warm caches gradually or rebuild timelines before routing traffic to them.' },
  ],
  exercises: [
    { task: 'A user with 50 M followers tweets. How long does pure push take with 40 workers inserting 10 000 ids/s each?', hint: 'Followers ÷ total insert rate.', check: '50 M ÷ 400 000/s = 125 s — too slow, hence the pull path.' },
    { task: 'Why store only tweet ids in the timeline cache?', hint: 'Think about edits, deletes and memory.', check: 'Ids are small and bodies stay in one place, so deletes and edits apply everywhere.' },
  ],
};
