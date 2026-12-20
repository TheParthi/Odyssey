import { c, interviewCredit, l, q, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 200000,
  components: [
    c('client', 'client', 'Viewers and creators', 1, 0),
    c('gw', 'gateway', 'API gateway', 40, 0.1),
    c('api', 'service', 'Video API (watch pages, metadata)', 200, 0.6),
    c('cache', 'cache', 'Metadata cache', 60, 0.2, 0.95),
    c('db', 'database', 'Video metadata database', 30, 2),
    c('upload', 'service', 'Upload service', 10, 20),
    c('transcode', 'service', 'Transcoding workers', 200, 800),
  ],
  links: [l('client', 'gw'), l('gw', 'api'), l('api', 'cache', 0.9), l('api', 'upload', 0.001), l('cache', 'db', 0.05), q('upload', 'transcode')],
};

export const i14: InterviewPrompt = {
  id: 'sdi-14',
  source: { label: 'I14', title: 'Design YouTube' },
  credit: interviewCredit('I14', 'Design YouTube', [
    { label: 'ByteByteGo — Design YouTube', url: 'https://bytebytego.com/courses/system-design-interview/design-youtube' },
    { label: 'Hello Interview — YouTube answer key', url: 'https://www.hellointerview.com/learn/system-design/answer-keys/youtube' },
  ]),
  statement:
    'Design a video platform: creators upload videos that are processed into several resolutions, and viewers anywhere stream them smoothly on any device and network, with view counts, search and recommendations around them.',
  functional: ['Upload a video with title and description.', 'Process into multiple resolutions and formats.', 'Stream with adaptive bitrate.', 'Show metadata, view counts and likes.'],
  nonFunctional: ['Playback starts in under 2 s; minimal rebuffering.', 'Uploads never lost; processing within minutes.', 'Global audience; video bytes served close to viewers.', 'Very read-heavy.'],
  clarifying: [
    { question: 'Max video size?', assumption: '256 GB / 12 hours.' },
    { question: 'Live streaming?', assumption: 'Out of scope.' },
    { question: 'Comments, search, recommendations?', assumption: 'Only as integration points.' },
  ],
  capacity: {
    input: { users: 864_000_000, requestsPerUserPerDay: 10, peakFactor: 2, bytesPerRequest: 2000 },
    expected: { averageRps: 100000, peakRps: 200000 },
    assumptions: ['864 M daily viewers, 10 API requests each (pages, metadata; video bytes go to the CDN).', 'Peak 2×.', '~2 KB per API response.'],
    derived: ['Uploads ≈ 0.1% of requests → ~100 videos/s on average, ~200/s at peak.', '8.64 B requests/day × 2 KB ≈ 17 TB/day of API responses served: transfer, not storage.', 'Video bytes dwarf everything else: a CDN serves them, not these servers.'],
  },
  api: [
    { method: 'POST', path: '/v1/uploads → { uploadId, signedUrls[] }', purpose: 'Start a resumable upload directly to storage.' },
    { method: 'GET', path: '/v1/videos/{id}', purpose: 'Metadata and manifest URL.' },
    { method: 'GET', path: 'CDN: /{id}/{rendition}/manifest + segments', purpose: 'Adaptive streaming.' },
  ],
  dataModel: [
    { entity: 'video', fields: ['id', 'owner', 'title', 'status', 'renditions[]', 'duration', 'created_at'], store: 'Sharded database + cache', why: 'Read constantly, updated rarely.' },
    { entity: 'segment', fields: ['video_id/rendition/n → bytes'], store: 'Object storage behind a CDN', why: 'Huge, immutable, cacheable.' },
    { entity: 'view_count', fields: ['video_id', 'count'], store: 'Sharded counters aggregated from events', why: 'High write rate, approximate is fine.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Plays manifests with adaptive bitrate; uploads in resumable parts.' },
    { id: 'gw', responsibility: 'Auth, routing, rate limits.' },
    { id: 'api', responsibility: 'Serves watch-page metadata; starts uploads.' },
    { id: 'cache', responsibility: 'Caches video metadata.' },
    { id: 'db', responsibility: 'Stores video metadata and status.' },
    { id: 'upload', responsibility: 'Tracks uploads, validates files, enqueues processing.' },
    { id: 'transcode', responsibility: 'Splits into segments and encodes each into several renditions in parallel.' },
  ],
  deepDives: [
    { topic: 'Processing pipeline', design: 'Split the source into chunks; transcode chunks in parallel into a ladder of resolutions; build manifests; mark ready.', tradeoff: 'Parallelism speeds processing but needs careful assembly and retries per chunk.' },
    { topic: 'Adaptive streaming', design: 'Segments of a few seconds per rendition; the player switches rendition based on measured bandwidth.', tradeoff: 'More files and storage; smooth playback.' },
    { topic: 'CDN strategy', design: 'Popular videos pushed to edges; long tail served from regional caches or origin.', tradeoff: 'Edge storage is costly; the long tail has higher start latency.' },
  ],
  flows: [
    { name: 'Upload', steps: ['Client gets signed URLs and uploads parts to storage.', 'Upload service validates and enqueues.', 'Transcoders process chunks and write segments.', 'Metadata marked ready; video becomes watchable.'] },
    { name: 'Watch', steps: ['Client fetches metadata (cache, then DB).', 'Player loads the manifest from the CDN.', 'Segments stream from the nearest edge.'] },
  ],
  scaling: ['CDN carries video bytes.', 'Transcoding as an elastic worker pool fed by a queue.', 'Metadata cached heavily; database sharded by video id.', 'View counts via event streams, not row updates.'],
  reliability: [
    { failure: 'Transcode worker dies mid-chunk', handling: 'Chunk task times out and is retried elsewhere.' },
    { failure: 'CDN edge outage', handling: 'DNS/anycast routes viewers to the next edge.' },
    { failure: 'Corrupt upload', handling: 'Validation rejects early; creator notified.' },
  ],
  security: ['Signed, expiring upload and segment URLs.', 'Content moderation and copyright matching in the pipeline.', 'DRM for premium content.'],
  tradeoffs: [
    { decision: 'Rendition ladder', chose: 'Several fixed renditions', gaveUp: 'Storage savings of fewer.' },
    { decision: 'View counts', chose: 'Approximate, aggregated', gaveUp: 'Exact real-time counts.' },
  ],
  alternatives: [
    { name: 'Transcode on demand', tradeoff: 'Saves storage for unwatched videos; slow first view.' },
    { name: 'Single rendition', tradeoff: 'Cheap; buffering on slow networks.' },
  ],
  evolution: [
    { change: 'Live streaming', response: 'Ingest servers, low-latency segments, real-time transcoding.' },
    { change: 'Cost pressure', response: 'Encode the long tail in fewer renditions; better codecs for popular videos.' },
  ],
  rubric: [
    { dimension: 'Upload pipeline', weak: 'Synchronous processing.', solid: 'Queue + transcoders.', strong: 'Chunked parallel transcoding with retries.' },
    { dimension: 'Delivery', weak: 'Serve from app servers.', solid: 'CDN.', strong: 'Adaptive bitrate and popularity-based caching.' },
    { dimension: 'Metadata', weak: 'One database.', solid: 'Cache.', strong: 'Sharding and async counters.' },
    { dimension: 'Cost', weak: 'Ignored.', solid: 'Mentioned.', strong: 'Storage vs encode vs CDN trade-offs.' },
  ],
  experiments: [
    { name: 'Upload surge ×3', what: 'A trend triples uploads.', design: vary(architecture, { links: [l('client', 'gw'), l('gw', 'api'), l('api', 'cache', 0.9), l('api', 'upload', 0.003), l('cache', 'db', 0.05), q('upload', 'transcode')] }), expect: { bottleneck: 'transcode', saturated: true }, lesson: 'Transcoding is the heaviest work per request; the queue holds the backlog while workers scale out.' },
    { name: 'Metadata cache cold', what: 'Half of metadata reads miss.', design: vary(architecture, { components: { cache: { hitRate: 0.5 } }, links: [l('client', 'gw'), l('gw', 'api'), l('api', 'cache', 0.9), l('api', 'upload', 0.001), l('cache', 'db', 0.5), q('upload', 'transcode')] }), expect: { bottleneck: 'db', saturated: true }, lesson: 'The database was sized for a 95% hit rate.' },
  ],
  exercises: [
    { task: 'A 10-minute video at 5 renditions averaging 2 Mb/s. Storage?', hint: 'Bits × seconds × renditions ÷ 8.', check: '2 Mb/s × 600 s × 5 ÷ 8 = 750 MB.' },
    { task: 'Why split a video into chunks before transcoding?', hint: 'Parallelism and retries.', check: 'Chunks transcode in parallel and a failure retries one chunk, not the whole video.' },
  ],
};
