import { c, interviewCredit, l, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 40000,
  components: [
    c('client', 'client', 'Desktop and mobile sync clients', 1, 0),
    c('gw', 'gateway', 'API gateway', 10, 0.1),
    c('meta', 'service', 'Metadata service', 40, 0.6),
    c('metadb', 'database', 'Metadata database', 20, 2),
    c('notify', 'service', 'Change notification service', 5, 1),
    c('upload', 'service', 'Block upload service', 20, 3),
    c('blob', 'database', 'Block storage', 40, 8),
  ],
  links: [l('client', 'gw'), l('gw', 'meta', 0.9), l('gw', 'upload', 0.1), l('meta', 'metadb', 0.2), l('meta', 'notify', 0.05), l('upload', 'blob')],
};

export const i13: InterviewPrompt = {
  id: 'sdi-13',
  source: { label: 'I13', title: 'Design Dropbox' },
  credit: interviewCredit('I13', 'Design Dropbox', [
    { label: 'Hello Interview — Dropbox', url: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/dropbox' },
  ]),
  statement:
    'Design a file sync and sharing service: users drop files into a folder on any device and the files appear on their other devices and for people they share with. Files range from a few bytes to tens of gigabytes, and edits to big files should not re-upload the whole file.',
  functional: ['Upload, download and delete files and folders.', 'Sync changes across a user’s devices.', 'Share files/folders with other users.', 'Keep version history.'],
  nonFunctional: ['Never lose a file once the upload is acknowledged.', 'Changes reach other devices within seconds.', 'Resumable transfers on bad networks.', 'Files up to 50 GB.'],
  clarifying: [
    { question: 'Conflict handling?', assumption: 'Keep both: the later write becomes a “conflicted copy”.' },
    { question: 'Version history?', assumption: '30 days.' },
    { question: 'Real-time collaborative editing?', assumption: 'No — whole-file sync only.' },
  ],
  capacity: {
    input: { users: 86_400_000, requestsPerUserPerDay: 20, peakFactor: 2, bytesPerRequest: 400000 },
    expected: { averageRps: 20000, peakRps: 40000 },
    assumptions: ['86.4 M daily users, 20 sync operations each.', '~10% are block uploads of 4 MB → ~400 KB per request on average.', 'Peak 2×.'],
    derived: ['~691 TB/day of uploads before deduplication.', 'Metadata is tiny per file but read on every sync — it needs its own fast store.'],
  },
  api: [
    { method: 'POST', path: '/v1/files/commit { path, blockHashes[], baseVersion }', purpose: 'Commit a new file version from block hashes.' },
    { method: 'PUT', path: '/v1/blocks/{hash}', purpose: 'Upload a missing block.' },
    { method: 'GET', path: '/v1/changes?cursor', purpose: 'Long-poll for changes since a cursor.' },
  ],
  dataModel: [
    { entity: 'file_version', fields: ['namespace_id', 'path', 'version', 'block_hashes[]', 'size', 'modified_at'], store: 'Sharded relational database by namespace', why: 'Transactional commits and a per-namespace change journal.' },
    { entity: 'block', fields: ['sha256 → bytes (4 MB max)'], store: 'Object storage, content-addressed', why: 'Deduplication and immutable blocks.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Watches the folder, splits files into 4 MB blocks, hashes them, uploads only missing blocks.' },
    { id: 'gw', responsibility: 'Auth and routing; separates metadata calls from block transfer.' },
    { id: 'meta', responsibility: 'Commits versions, detects conflicts, answers change-cursor polls.' },
    { id: 'metadb', responsibility: 'Stores file trees, versions and the change journal.' },
    { id: 'notify', responsibility: 'Wakes devices that are long-polling for a namespace.' },
    { id: 'upload', responsibility: 'Accepts block uploads, verifies hashes.' },
    { id: 'blob', responsibility: 'Stores immutable, deduplicated blocks.' },
  ],
  deepDives: [
    { topic: 'Chunking and dedup', design: 'Split into 4 MB blocks; the server returns which hashes it lacks; only those are uploaded.', tradeoff: 'An edit early in a file shifts later fixed blocks; content-defined chunking avoids that at more CPU cost.' },
    { topic: 'Commit protocol', design: 'Upload missing blocks first, then commit the version with its block list against a base version.', tradeoff: 'Orphan blocks from abandoned uploads need garbage collection.' },
    { topic: 'Sync notification', design: 'Clients long-poll a notification service and then fetch changes since their cursor.', tradeoff: 'Many idle connections; far fewer than polling metadata.' },
  ],
  flows: [
    { name: 'Upload', steps: ['Client hashes blocks and asks which are missing.', 'Client uploads missing blocks.', 'Client commits the version; metadata appends to the journal.', 'Notification wakes the user’s other devices.'] },
    { name: 'Sync down', steps: ['Device is woken.', 'Fetches changes since its cursor.', 'Downloads missing blocks and assembles the file.'] },
  ],
  scaling: ['Shard metadata by namespace (user or shared folder).', 'Block storage scales independently; dedup saves space.', 'Direct block transfer to storage with pre-signed URLs.', 'Cache hot metadata reads.'],
  reliability: [
    { failure: 'Upload interrupted', handling: 'Blocks already stored are kept; the client resumes with the missing ones.' },
    { failure: 'Concurrent edits', handling: 'Commit against a stale base version fails; client saves a conflicted copy.' },
    { failure: 'Storage node loss', handling: 'Blocks are replicated or erasure-coded across zones.' },
  ],
  security: ['Encrypt blocks at rest; TLS in transit.', 'Check share permissions on every metadata read; blocks are reachable only via signed URLs.', 'Cross-user dedup can leak file existence — limit dedup to within an account if that matters.'],
  tradeoffs: [
    { decision: 'Chunk size', chose: '4 MB fixed', gaveUp: 'Better dedup of small blocks.' },
    { decision: 'Conflicts', chose: 'Conflicted copies', gaveUp: 'Automatic merges.' },
  ],
  alternatives: [
    { name: 'Upload whole files', tradeoff: 'Simple; huge re-uploads for small edits.' },
    { name: 'Content-defined chunking', tradeoff: 'Robust to insertions; more CPU and variable sizes.' },
  ],
  evolution: [
    { change: 'LAN sync', response: 'Devices on the same network exchange blocks directly.' },
    { change: 'Team folders with admin controls', response: 'Namespaces owned by teams, with audit logs.' },
  ],
  rubric: [
    { dimension: 'Transfer', weak: 'Whole-file upload.', solid: 'Chunking.', strong: 'Hash-based dedup, resumable, direct to storage.' },
    { dimension: 'Metadata', weak: 'Mixed with blobs.', solid: 'Separate store.', strong: 'Journal + cursors per namespace.' },
    { dimension: 'Sync', weak: 'Polling everything.', solid: 'Notifications.', strong: 'Long-poll + cursor fetch with conflict handling.' },
    { dimension: 'Durability', weak: 'Unstated.', solid: 'Replication.', strong: 'Commit ordering, GC and erasure coding.' },
  ],
  experiments: [
    { name: 'No deduplication or delta sync', what: 'Block uploads triple.', design: vary(architecture, { links: [l('client', 'gw'), l('gw', 'meta', 0.7), l('gw', 'upload', 0.3), l('meta', 'metadb', 0.2), l('meta', 'notify', 0.05), l('upload', 'blob')] }), expect: { bottleneck: 'blob', saturated: true }, lesson: 'Sending only changed blocks is what keeps storage within capacity.' },
    { name: 'Metadata cache removed', what: 'Every metadata call reaches the database.', design: vary(architecture, { links: [l('client', 'gw'), l('gw', 'meta', 0.9), l('gw', 'upload', 0.1), l('meta', 'metadb'), l('meta', 'notify', 0.05), l('upload', 'blob')] }), expect: { bottleneck: 'metadb', saturated: true }, lesson: 'Sync clients ask “anything new?” constantly; most answers should never touch the database.' },
  ],
  exercises: [
    { task: 'A 1 GB file changes in one place. How much is uploaded with 4 MB blocks?', hint: 'Only the changed block(s).', check: 'One 4 MB block (two if the edit straddles a boundary).' },
    { task: 'Why commit metadata only after blocks are stored?', hint: 'What would other devices download?', check: 'Otherwise devices could see a version whose blocks do not exist yet.' },
  ],
};
