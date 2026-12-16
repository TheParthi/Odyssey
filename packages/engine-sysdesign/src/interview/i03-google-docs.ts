import { c, interviewCredit, l, q, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 20000,
  components: [
    c('client', 'client', 'Editors (browser tabs)', 1, 0),
    c('gw', 'gateway', 'WebSocket gateway', 10, 0.2),
    c('collab', 'service', 'Collaboration service (one owner per document)', 50, 2),
    c('oplog', 'queue', 'Operation log', 6, 0.2),
    c('snap', 'database', 'Snapshot store', 4, 20),
  ],
  links: [l('client', 'gw'), l('gw', 'collab'), l('collab', 'oplog'), q('oplog', 'snap', 0.005)],
};

export const i03: InterviewPrompt = {
  id: 'sdi-03',
  source: { label: 'I3', title: 'Design Google Docs' },
  credit: interviewCredit('I3', 'Design Google Docs', [
    { label: 'techinterview.org — Google Docs: collaborative editing and CRDTs', url: 'https://www.techinterview.org/post/3233460077/design-google-docs-collaborative-editing-and-crdts/' },
  ]),
  statement:
    'Design a collaborative document editor where many people edit the same document at once, see each other’s cursors and changes within a fraction of a second, work briefly offline, and never lose or scramble text when their edits overlap.',
  functional: ['Create, open and edit rich-text documents.', 'Real-time co-editing with presence (cursors, selections).', 'Version history and restore.', 'Share with view/comment/edit permissions.'],
  nonFunctional: ['Edits visible to collaborators within ~200 ms.', 'Convergence: every replica ends with identical text.', 'No acknowledged edit lost.', 'Documents with up to ~100 simultaneous editors.'],
  clarifying: [
    { question: 'Offline editing?', assumption: 'Short offline periods; changes merge on reconnect.' },
    { question: 'Document size?', assumption: 'Up to a few MB of text; images stored separately.' },
    { question: 'Conflict model?', assumption: 'Character-level merging; no locking.' },
  ],
  capacity: {
    input: { users: 8_640_000, requestsPerUserPerDay: 100, peakFactor: 2, bytesPerRequest: 100 },
    expected: { averageRps: 10000, peakRps: 20000 },
    assumptions: ['8.64 M daily editors, 100 operations each (batched keystrokes).', 'Peak 2× average.', '~100 B per operation in the log.'],
    derived: ['86.4 GB/day of operations; compact into snapshots and keep history at coarser granularity.', 'One WebSocket per open tab: ~2 M concurrent connections at peak if a quarter of users are online.'],
  },
  api: [
    { method: 'WS', path: '/docs/{id}/session', purpose: 'Bidirectional stream of operations and presence.' },
    { method: 'GET', path: '/v1/docs/{id}?version=n', purpose: 'Load a snapshot plus the operations after it.' },
    { method: 'POST', path: '/v1/docs/{id}/share', purpose: 'Grant permissions.' },
  ],
  dataModel: [
    { entity: 'operation', fields: ['doc_id', 'seq', 'author', 'op (insert/delete/format)', 'base_version'], store: 'Append-only log partitioned by doc_id', why: 'Ordered per document; replayable.' },
    { entity: 'snapshot', fields: ['doc_id', 'version', 'content blob'], store: 'Object store + metadata table', why: 'Fast loads without replaying the whole log.' },
    { entity: 'acl', fields: ['doc_id', 'principal', 'role'], store: 'Relational database', why: 'Permission checks and sharing queries.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Applies local edits immediately and sends operations; transforms incoming ones.' },
    { id: 'gw', responsibility: 'Holds WebSocket connections and routes them to the document’s owner server.' },
    { id: 'collab', responsibility: 'One server owns each open document: orders operations, transforms them, broadcasts results.' },
    { id: 'oplog', responsibility: 'Durably records ordered operations before they are acknowledged.' },
    { id: 'snap', responsibility: 'Periodic snapshots for fast loading and history.' },
  ],
  deepDives: [
    { topic: 'OT vs CRDT', design: 'Use a central owner per document running operational transformation: the server orders operations and transforms late ones against what came before.', tradeoff: 'OT needs a central order but keeps metadata small; CRDTs merge without a server at the cost of larger per-character metadata.' },
    { topic: 'Document ownership', design: 'Consistent hashing of doc_id to collab servers, with a lease so exactly one server orders each document.', tradeoff: 'Failover pauses editing for a few seconds while a new owner takes the lease.' },
    { topic: 'Snapshots', design: 'Snapshot every N operations or minutes; loads read the snapshot plus the log tail.', tradeoff: 'More snapshots cost storage; fewer make loads slow.' },
  ],
  flows: [
    { name: 'Typing', steps: ['Client applies the keystroke locally and sends op with its base version.', 'Owner transforms it against ops the client had not seen, assigns the next seq.', 'Owner appends to the op log, then broadcasts to all sessions.', 'Clients transform their pending ops against it.'] },
    { name: 'Open a document', steps: ['Client checks permissions via the API.', 'Loads the latest snapshot and the ops after it.', 'Opens a session with the owner server and starts receiving live ops.'] },
  ],
  scaling: ['Shard documents across collab servers by doc_id.', 'Gateways scale with connection count independently of editing load.', 'Batch keystrokes into operations every ~50 ms.', 'Very large audiences become read-only viewers fed from a broadcast fan-out.'],
  reliability: [
    { failure: 'Owner server crashes', handling: 'Lease expires; a new owner replays the op log from the last snapshot; clients resend unacknowledged ops.' },
    { failure: 'Client offline', handling: 'Queue ops locally; on reconnect send them with their base version for transformation.' },
    { failure: 'Op log unavailable', handling: 'Stop acknowledging edits (clients keep them pending) rather than accept edits that could be lost.' },
  ],
  security: ['Check ACLs on session open and re-check on permission changes.', 'Validate every operation server-side (bounds, allowed formatting).', 'Encrypt snapshots at rest; audit sharing changes.'],
  tradeoffs: [
    { decision: 'Concurrency control', chose: 'Central OT per document', gaveUp: 'Peer-to-peer CRDT merging.' },
    { decision: 'Durability point', chose: 'Ack after op-log append', gaveUp: 'Lower latency of acking from memory.' },
  ],
  alternatives: [
    { name: 'CRDT (e.g. sequence CRDT) with relay servers', tradeoff: 'Offline-first and serverless merging; larger documents and tombstones.' },
    { name: 'Paragraph locking', tradeoff: 'Simple; people block each other.' },
  ],
  evolution: [
    { change: 'Long offline sessions on mobile', response: 'Move to a CRDT so arbitrary divergence merges.' },
    { change: 'Comments and suggestions', response: 'Anchor them to positions that are transformed like cursors.' },
  ],
  rubric: [
    { dimension: 'Conflict resolution', weak: 'Last write wins on the whole doc.', solid: 'Mentions OT or CRDT.', strong: 'Explains transformation/convergence and why one owner orders ops.' },
    { dimension: 'Real-time transport', weak: 'Polling.', solid: 'WebSockets.', strong: 'Gateway + owner routing, presence, backpressure.' },
    { dimension: 'Storage', weak: 'Rewrite the whole document per keystroke.', solid: 'Op log.', strong: 'Op log + snapshots + history compaction.' },
    { dimension: 'Failure handling', weak: 'None.', solid: 'Replication.', strong: 'Ownership leases, replay, client resend of pending ops.' },
  ],
  experiments: [
    { name: 'Snapshot on every operation', what: 'Write a full snapshot for each op.', design: vary(architecture, { links: [l('client', 'gw'), l('gw', 'collab'), l('collab', 'oplog'), l('oplog', 'snap')] }), expect: { bottleneck: 'snap', saturated: true }, lesson: 'Snapshots are expensive; append ops and snapshot rarely.' },
    { name: 'Too few collaboration servers', what: 'Only 30 owners.', design: vary(architecture, { components: { collab: { replicas: 30 } } }), expect: { bottleneck: 'collab', saturated: true }, lesson: 'Ordering and transforming is CPU work; shard documents over enough owners.' },
  ],
  exercises: [
    { task: 'Two users type at position 5 of "hello world" at the same time: A inserts "X", B deletes the character at 5. Write what the server does with B’s op if A’s arrived first.', hint: 'A’s insert shifts later positions.', check: 'Position 5 is the space. A’s insert pushes it to 6, so B’s delete becomes a delete at 6 and both replicas end with "helloXworld".' },
    { task: 'Estimate concurrent WebSockets if 25% of 8.64 M users are online at peak with 1.2 tabs each.', hint: 'Multiply.', check: '≈ 2.6 M connections.' },
  ],
};
