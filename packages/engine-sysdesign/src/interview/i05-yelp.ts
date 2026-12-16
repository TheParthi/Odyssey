import { c, interviewCredit, l, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 10000,
  components: [
    c('client', 'client', 'Mobile apps searching nearby', 1, 0),
    c('lb', 'gateway', 'Load balancer', 2, 0.1),
    c('search', 'service', 'Nearby search service', 60, 4),
    c('cache', 'cache', 'Geo-cell result cache', 20, 1, 0.8),
    c('geo', 'database', 'Geo index (geohash cells) read replicas', 16, 5),
  ],
  links: [l('client', 'lb'), l('lb', 'search'), l('search', 'cache'), l('cache', 'geo', 0.2)],
};

export const i05: InterviewPrompt = {
  id: 'sdi-05',
  source: { label: 'I5', title: 'Design Yelp' },
  credit: interviewCredit('I5', 'Design Yelp', [
    { label: 'AlgoMaster blog — Designing a proximity service like Yelp', url: 'https://blog.algomaster.io/p/designing-proximity-service-like-yelp' },
    { label: 'techinterview.org — proximity service (Yelp nearby search)', url: 'https://www.techinterview.org/post/3233460030/design-a-proximity-service-yelp-nearby-search/' },
  ]),
  statement:
    'Design a local-business discovery service: users search for places near them (“coffee within 2 km, open now”), see ratings and reviews, and business owners update their listings. Searches are constant; business data changes slowly.',
  functional: ['Search businesses by location, radius, category and filters.', 'View a business with photos, rating and reviews.', 'Write reviews; owners edit listings.', 'Sort by distance, rating or relevance.'],
  nonFunctional: ['Search p99 under 200 ms.', 'Highly available reads; listing edits may take minutes to appear.', 'Read-heavy: ~100 searches per write.', '~200 M businesses worldwide.'],
  clarifying: [
    { question: 'Must new businesses appear instantly?', assumption: 'No; within minutes.' },
    { question: 'Max radius?', assumption: '50 km, default 2 km.' },
    { question: 'Real-time “open now”?', assumption: 'Computed from stored hours at query time.' },
  ],
  capacity: {
    input: { users: 43_200_000, requestsPerUserPerDay: 10, peakFactor: 2, bytesPerRequest: 200 },
    expected: { averageRps: 5000, peakRps: 10000 },
    assumptions: ['43.2 M daily users, 10 searches each.', 'Peak 2× average (lunch and dinner).', '~200 B of search log per request.'],
    derived: ['86.4 GB/day of search logs.', '200 M businesses × ~1 KB core record ≈ 200 GB — the geo index fits in memory across a few dozen nodes.'],
  },
  api: [
    { method: 'GET', path: '/v1/search?lat&lng&radius&category&openNow&cursor', purpose: 'Nearby search with pagination.' },
    { method: 'GET', path: '/v1/businesses/{id}', purpose: 'Business details.' },
    { method: 'POST', path: '/v1/businesses/{id}/reviews', purpose: 'Write a review.' },
  ],
  dataModel: [
    { entity: 'business', fields: ['id', 'name', 'lat', 'lng', 'geohash6', 'categories', 'hours', 'rating_avg', 'rating_count'], store: 'Relational primary + search/geo index', why: 'Edits are transactional; search needs a spatial index.' },
    { entity: 'review', fields: ['id', 'business_id', 'user_id', 'stars', 'text', 'created_at'], store: 'Sharded by business_id', why: 'Read together for one business.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Sends location and filters; paginates results.' },
    { id: 'lb', responsibility: 'Routes requests to search servers in the nearest region.' },
    { id: 'search', responsibility: 'Converts location + radius to geohash cells (with neighbours), queries cells, filters, ranks.' },
    { id: 'cache', responsibility: 'Caches per-cell business lists; popular cells hit nearly always.' },
    { id: 'geo', responsibility: 'Geo index replicas: business ids per geohash cell, rebuilt from the primary.' },
  ],
  deepDives: [
    { topic: 'Spatial index', design: 'Geohash precision chosen from the radius; query the cell and its 8 neighbours, then filter by exact distance.', tradeoff: 'Geohash is simple and shardable; quadtrees adapt to density but are harder to distribute.' },
    { topic: 'Ranking', design: 'Score = f(distance, rating, review count, open now); compute on the candidate set only.', tradeoff: 'Richer ranking needs more features per candidate and more latency.' },
    { topic: 'Rating updates', design: 'Store rating_sum and rating_count; update on review write; index refreshes asynchronously.', tradeoff: 'Ratings in search may lag by minutes.' },
  ],
  flows: [
    { name: 'Nearby search', steps: ['Client sends lat/lng and radius.', 'Search service computes cells and asks the cache per cell.', 'Misses read the geo index; results are filtered by distance and hours.', 'Ranked page returned with a cursor.'] },
    { name: 'Owner edits hours', steps: ['Owner updates the listing in the primary database.', 'Change data capture publishes the change.', 'Index builder updates the geo index and invalidates affected cell caches.'] },
  ],
  scaling: ['Read replicas of the geo index per region.', 'Cache per-cell results; cells are naturally shared by nearby users.', 'Shard reviews by business id.', 'Adaptive cell size in dense cities.'],
  reliability: [
    { failure: 'Geo index replica down', handling: 'Load balancer removes it; others absorb reads.' },
    { failure: 'Cache cold after deploy', handling: 'Warm popular cells before shifting traffic.' },
    { failure: 'Primary database down', handling: 'Searches continue from the index; edits are queued or rejected.' },
  ],
  security: ['Rate-limit reviews per account; detect review fraud rings.', 'Do not log precise user locations longer than needed; coarsen them.'],
  tradeoffs: [
    { decision: 'Index type', chose: 'Geohash cells', gaveUp: 'Adaptive quadtree density.' },
    { decision: 'Freshness', chose: 'Async index updates', gaveUp: 'Instant visibility of edits.' },
  ],
  alternatives: [
    { name: 'Database spatial extension (PostGIS)', tradeoff: 'Rich queries; harder to scale reads to this volume alone.' },
    { name: 'Search engine with geo queries', tradeoff: 'Text + geo in one place; heavier operations.' },
  ],
  evolution: [
    { change: 'Real-time wait times', response: 'Separate fast-changing store keyed by business id, joined at query time.' },
    { change: 'Personalised ranking', response: 'Add a re-ranking stage with user features over the candidate set.' },
  ],
  rubric: [
    { dimension: 'Spatial indexing', weak: 'Scan all businesses.', solid: 'Geohash or quadtree.', strong: 'Neighbour cells, precision choice, dense-area handling.' },
    { dimension: 'Read scaling', weak: 'Single database.', solid: 'Replicas.', strong: 'Per-cell caching and regional replicas.' },
    { dimension: 'Writes', weak: 'Ignores reviews.', solid: 'Separate review store.', strong: 'Async rating aggregation and index refresh.' },
    { dimension: 'Product sense', weak: 'Distance only.', solid: 'Filters and sorting.', strong: 'Ranking signals and freshness budgets.' },
  ],
  experiments: [
    { name: 'New city: cache hit rate falls to 50%', what: 'Half the cell lookups miss.', design: vary(architecture, { components: { cache: { hitRate: 0.5 } }, links: [l('client', 'lb'), l('lb', 'search'), l('search', 'cache'), l('cache', 'geo', 0.5)] }), expect: { bottleneck: 'geo', saturated: true }, lesson: 'The index was sized for an 80% hit rate; cache warming matters on launches.' },
    { name: 'Lunch rush ×1.5', what: 'Arrival 15 000/s.', design: vary(architecture, { arrivalRate: 15000 }), expect: { bottleneck: 'search', saturated: true }, lesson: 'The ranking tier saturates first; it is stateless and easy to scale.' },
  ],
  exercises: [
    { task: 'Which geohash precision suits a 2 km radius?', hint: 'Precision 5 cells are ~4.9 km wide; precision 6 ~1.2 km.', check: 'Precision 5 with neighbours (or 6 with a wider ring) covers 2 km while keeping few cells.' },
    { task: 'Why query neighbouring cells as well?', hint: 'Users near a cell edge.', check: 'A business 100 m away can be in the adjacent cell with a different prefix.' },
  ],
};
