import { c, interviewCredit, l, q, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'players',
  arrivalRate: 50000,
  components: [
    c('players', 'client', 'Music players reporting plays', 1, 0),
    c('ingest', 'gateway', 'Play-event ingest', 10, 0.1),
    c('stream', 'queue', 'Play-event stream (partitioned by song)', 10, 0.1),
    c('agg', 'service', 'Windowed counters / heavy-hitter aggregators', 20, 0.3),
    c('topk', 'database', 'Top-K result store', 2, 5),
  ],
  links: [l('players', 'ingest'), l('ingest', 'stream'), q('stream', 'agg'), l('agg', 'topk', 0.001)],
};

export const i04: InterviewPrompt = {
  id: 'sdi-04',
  source: { label: 'I4', title: 'Design Spotify Top K Songs' },
  credit: interviewCredit('I4', 'Design Spotify Top K Songs', [
    { label: 'DEV Community — Designing the Spotify Top K', url: 'https://dev.to/zeeshanali0704/designing-the-spotify-top-k-ef6' },
    { label: 'Medium — Top K songs on music streaming apps', url: 'https://medium.com/@ishwarya1011.hidkimath/system-design-top-k-songs-played-on-music-streaming-applications-12d7104834d2' },
  ]),
  statement:
    'Design the service behind “Top 50 songs right now”: from a firehose of play events, keep the K most-played songs over sliding windows (last hour, day, week), globally and per country, and serve those charts to every app with low latency.',
  functional: ['Ingest a play event for every song play (after 30 s of listening).', 'Compute top K per window (1 h, 1 d, 7 d) and per country.', 'Serve the current chart quickly to clients.', 'Keep past charts for history.'],
  nonFunctional: ['Charts may be up to a minute stale.', 'Ingest tens of thousands of events per second at peak.', 'Approximate counts acceptable for the long tail; exact for the top.', 'Chart reads are cheap and cached.'],
  clarifying: [
    { question: 'Exact or approximate?', assumption: 'Top K must be right; counts may be approximate within a small error.' },
    { question: 'How fresh?', assumption: '1-minute update cadence.' },
    { question: 'Fraud (bots replaying songs)?', assumption: 'Out of scope for the core, but filter obvious duplicates per user.' },
  ],
  capacity: {
    input: { users: 108_000_000, requestsPerUserPerDay: 20, peakFactor: 2, bytesPerRequest: 100 },
    expected: { averageRps: 25000, peakRps: 50000 },
    assumptions: ['108 M daily listeners, 20 plays each.', 'Peak 2× average.', '~100 B per play event.'],
    derived: ['2.16 B events/day → 216 GB/day raw; raw events go to cold storage, aggregates stay hot.', 'Exact counters for 100 M songs × 3 windows × 200 countries is too much state; count-min sketch + a small heap per window keeps it bounded.'],
  },
  api: [
    { method: 'POST', path: '/v1/plays { userId, songId, country, ts }', purpose: 'Client reports a play (batched).' },
    { method: 'GET', path: '/v1/charts?window=1h&country=IN&k=50', purpose: 'Serve the current chart.' },
  ],
  dataModel: [
    { entity: 'play_event', fields: ['user_id', 'song_id', 'country', 'ts'], store: 'Partitioned log, then object storage', why: 'Append-only firehose; replayable.' },
    { entity: 'chart', fields: ['window', 'country', 'computed_at', 'entries[songId,count]'], store: 'Key-value store + CDN cache', why: 'Tiny, read-mostly result.' },
  ],
  architecture,
  components: [
    { id: 'players', responsibility: 'Report plays in batches; read charts.' },
    { id: 'ingest', responsibility: 'Authenticates and validates play events, writes them to the stream.' },
    { id: 'stream', responsibility: 'Durable, partitioned log; partitions by song so one aggregator owns each song’s counts.' },
    { id: 'agg', responsibility: 'Maintain per-window counts (exact for candidates, sketch for the tail) and a min-heap of size K; publish every minute.' },
    { id: 'topk', responsibility: 'Holds published charts; read by the chart API and CDN.' },
  ],
  deepDives: [
    { topic: 'Counting at scale', design: 'Partition by song; each aggregator keeps counts in time buckets (e.g. 1-minute) and sums buckets for a window; a merger combines per-partition top lists.', tradeoff: 'Partitioning by song makes merges exact; partitioning by user would need a shuffle.' },
    { topic: 'Sliding windows', design: 'Ring buffer of minute buckets; the 1-hour window adds the newest bucket and subtracts the one leaving.', tradeoff: 'Memory grows with window length ÷ bucket size.' },
    { topic: 'Approximation', design: 'Count-min sketch for all songs, exact counters only for songs that ever enter a candidate heap.', tradeoff: 'Sketch overestimates; the heap’s exact counters protect the reported numbers.' },
  ],
  flows: [
    { name: 'Play to chart', steps: ['Player batches plays and posts them.', 'Ingest writes events to the stream, keyed by song.', 'Aggregator updates the minute bucket and its heap.', 'Every minute the merger publishes top K to the store.'] },
    { name: 'Read chart', steps: ['App requests the chart.', 'CDN or cache serves the stored result.', 'On a miss the chart API reads the store.'] },
  ],
  scaling: ['Add stream partitions and aggregators together.', 'Pre-aggregate on ingest hosts (combine plays per song per second).', 'Serve charts from CDN: they change once a minute.'],
  reliability: [
    { failure: 'Aggregator crash', handling: 'Restore state from a checkpoint and replay the stream from its offset.' },
    { failure: 'Hot new release', handling: 'Pre-aggregation on ingest and splitting a hot song across sub-keys merged later.' },
    { failure: 'Store unavailable', handling: 'Keep serving the last chart from cache; charts are allowed to be stale.' },
  ],
  security: ['Authenticate play events; rate-limit per user to dampen bot inflation.', 'Detect repeated plays from one account and discount them.'],
  tradeoffs: [
    { decision: 'Freshness', chose: '1-minute batches', gaveUp: 'Per-event chart updates.' },
    { decision: 'State', chose: 'Sketch + candidate heap', gaveUp: 'Exact counts for every song.' },
  ],
  alternatives: [
    { name: 'Batch job (hourly MapReduce)', tradeoff: 'Simple and exact; charts an hour stale.' },
    { name: 'Lambda architecture', tradeoff: 'Fast approximate + slow exact corrections; two code paths.' },
  ],
  evolution: [
    { change: 'Personalised charts per user', response: 'Different problem: recommendation pipeline, not global counting.' },
    { change: 'Per-city charts', response: 'More (window, region) heaps; same pipeline keyed by region.' },
  ],
  rubric: [
    { dimension: 'Estimation', weak: 'No numbers.', solid: 'Event rate and storage.', strong: 'Shows exact state is too big and motivates sketches.' },
    { dimension: 'Windowing', weak: 'Recount from scratch.', solid: 'Time buckets.', strong: 'Sliding sum with bucket expiry and late events.' },
    { dimension: 'Distribution', weak: 'One counter server.', solid: 'Partitioned counting.', strong: 'Partition by song, merge partial top lists correctly, handle hot keys.' },
    { dimension: 'Serving', weak: 'Compute on read.', solid: 'Precomputed charts.', strong: 'CDN caching and staleness budget.' },
  ],
  experiments: [
    { name: 'Write every play to the database', what: 'Skip aggregation; persist each event.', design: vary(architecture, { links: [l('players', 'ingest'), l('ingest', 'stream'), l('stream', 'agg'), l('agg', 'topk')] }), expect: { bottleneck: 'topk', saturated: true }, lesson: 'The store handles a handful of chart writes, not 50 000 events/s.' },
    { name: 'Big release spikes plays ×1.5', what: 'Arrival rate 75 000/s.', design: vary(architecture, { arrivalRate: 75000 }), expect: { bottleneck: 'agg', saturated: true }, lesson: 'Aggregators saturate first; pre-aggregate or add partitions.' },
  ],
  exercises: [
    { task: 'Memory for 1-minute buckets of a 7-day window for 10 000 candidate songs, 8 bytes per count.', hint: '7 × 24 × 60 buckets.', check: '10 080 × 10 000 × 8 B ≈ 806 MB — use hourly buckets for the weekly window.' },
    { task: 'Why does partitioning by song make the final merge exact?', hint: 'Where do all plays of one song go?', check: 'Each song’s full count lives on one partition, so the global top K is within the union of per-partition top K lists.' },
  ],
};
