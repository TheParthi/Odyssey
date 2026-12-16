import { c, interviewCredit, l, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 2000,
  components: [
    c('client', 'client', 'Browsers and CLI tools', 1, 0),
    c('lb', 'gateway', 'Load balancer', 2, 0.2),
    c('app', 'service', 'Paste service', 12, 4),
    c('cache', 'cache', 'Paste cache (metadata + small bodies)', 4, 0.5, 0.9),
    c('blob', 'database', 'Object storage (paste bodies)', 10, 20),
    c('meta', 'database', 'Metadata database', 4, 5),
  ],
  links: [l('client', 'lb'), l('lb', 'app'), l('app', 'cache'), l('cache', 'blob', 0.1), l('cache', 'meta', 0.1)],
};

export const i07: InterviewPrompt = {
  id: 'sdi-07',
  source: { label: 'I7', title: 'Design Pastebin' },
  credit: interviewCredit('I7', 'Design Pastebin', [
    { label: 'System Design Primer — Pastebin.com (or Bit.ly)', url: 'https://github.com/donnemartin/system-design-primer/blob/master/solutions/system_design/pastebin/README.md' },
  ]),
  statement:
    'Design a service where anyone can paste a block of text, get a short shareable URL, and let others read it until it expires. Pastes range from one line to several megabytes, most are read a few times, and a few go viral.',
  functional: ['Create a paste (text, optional language, expiry, visibility) and get a URL.', 'Read a paste by URL, raw or highlighted.', 'Delete own pastes; expire pastes automatically.', 'Show basic view counts.'],
  nonFunctional: ['Read p99 under 100 ms for small pastes.', 'Durable until expiry.', 'Pastes up to 10 MB.', 'Unlisted pastes must not be discoverable.'],
  clarifying: [
    { question: 'Max size?', assumption: '10 MB; larger is refused.' },
    { question: 'Default expiry?', assumption: 'Never, with options from 10 minutes to 1 year.' },
    { question: 'Editing?', assumption: 'No; pastes are immutable — a new version is a new paste.' },
  ],
  capacity: {
    input: { users: 8_640_000, requestsPerUserPerDay: 10, peakFactor: 2, bytesPerRequest: 1000 },
    expected: { averageRps: 1000, peakRps: 2000 },
    assumptions: ['8.64 M daily users, 10 requests each (mostly reads).', 'Writes are 10% of requests, average paste 10 KB → 1 KB per request.', 'Peak 2× average.'],
    derived: ['86.4 GB/day of new paste bodies; ~31.5 TB/year before expiry.', 'Bodies go to object storage; only metadata (~200 B) goes to the database.'],
  },
  api: [
    { method: 'POST', path: '/v1/pastes { content, lang?, expiresIn?, visibility } → { id, url }', purpose: 'Create.' },
    { method: 'GET', path: '/{id} and /raw/{id}', purpose: 'Read highlighted or raw.' },
    { method: 'DELETE', path: '/v1/pastes/{id}', purpose: 'Owner deletes.' },
  ],
  dataModel: [
    { entity: 'paste_meta', fields: ['id', 'owner_id?', 'size', 'lang', 'visibility', 'created_at', 'expires_at', 'body_key'], store: 'Relational or key-value store', why: 'Small rows, indexed by id and expiry.' },
    { entity: 'paste_body', fields: ['body_key → bytes (compressed)'], store: 'Object storage', why: 'Cheap, durable storage for large blobs.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Creates and reads pastes.' },
    { id: 'lb', responsibility: 'Spreads traffic; terminates TLS.' },
    { id: 'app', responsibility: 'Validates size, generates ids, writes body then metadata; serves reads.' },
    { id: 'cache', responsibility: 'Holds hot pastes (metadata and bodies under 1 MB).' },
    { id: 'blob', responsibility: 'Stores compressed paste bodies.' },
    { id: 'meta', responsibility: 'Stores metadata and expiry index.' },
  ],
  deepDives: [
    { topic: 'Ids', design: 'Random 8-character base62 ids (≈2 × 10^14) checked for collision on insert.', tradeoff: 'Random ids hide unlisted pastes; sequential ids would be enumerable.' },
    { topic: 'Expiry', design: 'Expired pastes are filtered on read immediately; a background job deletes them from storage in batches using an expiry index.', tradeoff: 'Storage is freed lazily; reads must always check expiry.' },
    { topic: 'Large pastes', design: 'Upload bodies over 1 MB directly to object storage with a pre-signed URL; serve via CDN.', tradeoff: 'More moving parts; keeps app servers light.' },
  ],
  flows: [
    { name: 'Create', steps: ['Client posts content.', 'App compresses and writes the body to object storage.', 'App writes metadata pointing to the body.', 'App returns the URL.'] },
    { name: 'Read', steps: ['Client opens the URL.', 'App checks cache; on miss reads metadata and body.', 'App checks expiry/visibility and returns content.'] },
  ],
  scaling: ['Stateless app tier scales horizontally.', 'CDN for public, popular pastes.', 'Partition metadata by id hash.', 'Object storage scales on its own.'],
  reliability: [
    { failure: 'Body written, metadata write fails', handling: 'Orphaned body is cleaned up by a sweeper; the client retries creation.' },
    { failure: 'Cache node lost', handling: 'Reads fall through to storage; rebuild on demand.' },
    { failure: 'Region outage', handling: 'Object storage replicated cross-region; metadata replicas promote.' },
  ],
  security: ['Scan for leaked credentials and malware; allow abuse reports.', 'Unlisted pastes use unguessable ids and are excluded from search engines.', 'Rate-limit anonymous creation.'],
  tradeoffs: [
    { decision: 'Body storage', chose: 'Object storage', gaveUp: 'Single database simplicity.' },
    { decision: 'Expiry', chose: 'Lazy deletion + read filter', gaveUp: 'Exact-time deletion.' },
  ],
  alternatives: [
    { name: 'Store bodies in the database', tradeoff: 'One system; expensive and slow for large blobs.' },
    { name: 'Content-addressed bodies (hash as key)', tradeoff: 'Deduplicates identical pastes; deletes need reference counts.' },
  ],
  evolution: [
    { change: 'Private pastes for teams', response: 'Add ACLs and authenticated reads; disable CDN caching for them.' },
    { change: 'Syntax highlighting server-side', response: 'Render once on create, cache the HTML.' },
  ],
  rubric: [
    { dimension: 'Storage split', weak: 'Everything in one table.', solid: 'Blobs in object storage.', strong: 'Explains sizes, costs and consistency between body and metadata.' },
    { dimension: 'Read path', weak: 'No caching.', solid: 'Cache.', strong: 'Cache + CDN and when each applies.' },
    { dimension: 'Expiry', weak: 'Ignored.', solid: 'TTL.', strong: 'Read-time filtering plus batched cleanup.' },
    { dimension: 'Abuse', weak: 'Ignored.', solid: 'Rate limits.', strong: 'Scanning, reports, unlisted id design.' },
  ],
  experiments: [
    { name: 'Cache hit rate falls to 50%', what: 'Half the reads reach storage.', design: vary(architecture, { components: { cache: { hitRate: 0.5 } }, links: [l('client', 'lb'), l('lb', 'app'), l('app', 'cache'), l('cache', 'blob', 0.5), l('cache', 'meta', 0.5)] }), expect: { bottleneck: 'blob', saturated: true }, lesson: 'Object storage is slow per request; the cache is carrying the read load.' },
    { name: 'A paste goes viral ×3', what: 'Arrival 6 000/s.', design: vary(architecture, { arrivalRate: 6000 }), expect: { bottleneck: 'app', saturated: true }, lesson: 'The app tier breaks first; a CDN in front would absorb a single viral paste entirely.' },
  ],
  exercises: [
    { task: 'How long until 8-character random ids have a 50% chance of a collision?', hint: 'Birthday bound ≈ 1.18 × √N.', check: '√(62^8) ≈ 1.5 × 10^7, ×1.18 ≈ 1.7 × 10^7 pastes — so collisions must be checked on insert.' },
    { task: 'Design the expiry cleanup so it never scans the whole table.', hint: 'Index by expiry time.', check: 'Index on expires_at; delete in batches where expires_at < now.' },
  ],
};
