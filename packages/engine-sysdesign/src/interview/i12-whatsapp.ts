import { c, interviewCredit, l, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 300000,
  components: [
    c('client', 'client', 'Phones with persistent connections', 1, 0),
    c('gw', 'gateway', 'Connection gateways (WebSocket)', 100, 0.2),
    c('chat', 'service', 'Chat service (routing + delivery)', 150, 0.4),
    c('store', 'database', 'Message store (per-conversation log)', 100, 0.5),
    c('presence', 'cache', 'Session/presence registry', 20, 0.1),
    c('push', 'service', 'Push notification senders', 20, 0.5),
  ],
  links: [l('client', 'gw'), l('gw', 'chat'), l('chat', 'store', 0.5), l('chat', 'presence', 0.5), l('chat', 'push', 0.1)],
};

export const i12: InterviewPrompt = {
  id: 'sdi-12',
  source: { label: 'I12', title: 'Design WhatsApp' },
  credit: interviewCredit('I12', 'Design WhatsApp', [
    { label: 'ByteByteGo — Design a chat system', url: 'https://bytebytego.com/courses/system-design-interview/design-a-chat-system' },
    { label: 'Karan Pratap Singh — System design: WhatsApp', url: 'https://dev.to/karanpratapsingh/system-design-whatsapp-fld' },
    { label: 'Hello Interview — WhatsApp', url: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/whatsapp' },
  ]),
  statement:
    'Design a mobile messaging app: one-to-one and group chats (up to a few hundred members), delivery and read receipts, online/last-seen status, and messages that reach offline users when they reconnect — for hundreds of millions of daily users.',
  functional: ['Send and receive 1:1 and group messages.', 'Sent / delivered / read receipts.', 'Deliver queued messages when a user reconnects; push notify while offline.', 'Online status and last seen.'],
  nonFunctional: ['Delivery under 500 ms when both are online.', 'No message loss; order preserved within a conversation.', 'Messages end-to-end encrypted; servers cannot read them.', 'Works on poor mobile networks.'],
  clarifying: [
    { question: 'Server-side history?', assumption: 'Kept until delivered to all devices, then deleted (device holds history).' },
    { question: 'Group size?', assumption: 'Up to 256 members.' },
    { question: 'Media?', assumption: 'Uploaded to object storage; messages carry encrypted links.' },
  ],
  capacity: {
    input: { users: 432_000_000, requestsPerUserPerDay: 40, peakFactor: 1.5, bytesPerRequest: 100 },
    expected: { averageRps: 200000, peakRps: 300000 },
    assumptions: ['432 M daily users, 40 events each (messages, receipts, presence).', 'Peak 1.5× average.', '~100 B per event, encrypted.'],
    derived: ['~1.7 TB/day of events through the system; stored only until delivered.', '432 M open connections at ~50 k per gateway ≈ 8 600 gateway processes at peak connectivity.'],
  },
  api: [
    { method: 'WS', path: 'send { convId, clientMsgId, ciphertext }', purpose: 'Send over the persistent connection.' },
    { method: 'WS', path: 'ack { msgId, state: delivered|read }', purpose: 'Receipts.' },
    { method: 'GET', path: '/v1/sync?since=cursor', purpose: 'Fetch undelivered messages on reconnect.' },
  ],
  dataModel: [
    { entity: 'message', fields: ['conv_id', 'seq', 'msg_id', 'sender', 'ciphertext', 'created_at'], store: 'Wide-column store partitioned by conv_id, ordered by seq', why: 'Per-conversation order and fast range reads.' },
    { entity: 'inbox', fields: ['user_id', 'device_id', 'pending msg refs'], store: 'Key-value store', why: 'What each device still needs.' },
    { entity: 'session', fields: ['user_id', 'device_id', 'gateway_id', 'last_seen'], store: 'In-memory registry with TTL', why: 'Route messages to the right gateway.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Encrypts, keeps a connection open, retries with client message ids.' },
    { id: 'gw', responsibility: 'Holds persistent connections; heartbeats.' },
    { id: 'chat', responsibility: 'Assigns sequence numbers, persists, looks up recipients’ gateways, delivers or queues.' },
    { id: 'store', responsibility: 'Durable per-conversation logs until delivered.' },
    { id: 'presence', responsibility: 'Maps users/devices to gateways; online status.' },
    { id: 'push', responsibility: 'Wakes offline devices through platform push services.' },
  ],
  deepDives: [
    { topic: 'Ordering and exactly-once display', design: 'Server assigns a per-conversation sequence; clients dedupe by client message id and render by sequence.', tradeoff: 'A single sequencer per conversation limits per-chat throughput (fine for chats).' },
    { topic: 'Groups', design: 'Fan-out on the server to each member’s inbox; sender-key encryption so the message is encrypted once.', tradeoff: 'Large groups multiply writes; capped at 256.' },
    { topic: 'Presence', design: 'Heartbeat updates with TTL; last-seen written lazily; status pushed only to contacts with an open chat.', tradeoff: 'Slightly stale status in exchange for much less traffic.' },
  ],
  flows: [
    { name: 'Send to online user', steps: ['Sender’s gateway forwards to chat service.', 'Chat persists with a sequence and acks “sent”.', 'Registry gives recipient’s gateway; message delivered.', 'Recipient acks; “delivered” flows back to sender.'] },
    { name: 'Recipient offline', steps: ['No live session found.', 'Message stays in the inbox; push notification sent.', 'On reconnect the device syncs from its cursor and acks.'] },
  ],
  scaling: ['Gateways scale by connection count; sticky per device.', 'Partition conversations by conv_id across chat and store.', 'Registry sharded by user id.', 'Delete delivered messages to keep storage small.'],
  reliability: [
    { failure: 'Gateway crash', handling: 'Clients reconnect elsewhere and sync from their cursor; nothing lost because the store has the message.' },
    { failure: 'Duplicate send after timeout', handling: 'Client message id makes the send idempotent.' },
    { failure: 'Push provider outage', handling: 'Messages wait in inboxes until the app is opened.' },
  ],
  security: ['End-to-end encryption; servers handle only ciphertext and minimal metadata.', 'Device key verification and safety numbers.', 'Rate limits against spam; report and block.'],
  tradeoffs: [
    { decision: 'History location', chose: 'Device-held history', gaveUp: 'Server-side search and easy multi-device history.' },
    { decision: 'Presence', chose: 'Lazy, TTL-based', gaveUp: 'Exact real-time status.' },
  ],
  alternatives: [
    { name: 'Long polling instead of WebSockets', tradeoff: 'Simpler infrastructure; more overhead and latency.' },
    { name: 'Server-stored history (cloud chat)', tradeoff: 'Multi-device sync and search; weaker privacy story and large storage.' },
  ],
  evolution: [
    { change: 'Multi-device', response: 'Per-device inboxes and keys; fan-out to each device.' },
    { change: 'Voice/video calls', response: 'Signalling over the chat channel; media peer-to-peer or via relays.' },
  ],
  rubric: [
    { dimension: 'Connections', weak: 'HTTP polling only.', solid: 'WebSockets.', strong: 'Gateway sizing, session registry, reconnect + sync.' },
    { dimension: 'Delivery guarantees', weak: 'Fire and forget.', solid: 'Acks.', strong: 'Sequence numbers, idempotent sends, offline inbox.' },
    { dimension: 'Groups', weak: 'Ignored.', solid: 'Fan-out.', strong: 'Fan-out cost, caps and sender keys.' },
    { dimension: 'Privacy', weak: 'Plaintext on server.', solid: 'TLS.', strong: 'End-to-end encryption and its design consequences.' },
  ],
  experiments: [
    { name: 'New Year’s Eve ×2', what: 'Arrival 600 000/s.', design: vary(architecture, { arrivalRate: 600000 }), expect: { bottleneck: 'chat', saturated: true }, lesson: 'Every tier saturates; the chat service, running at 80% on a normal day, goes first.' },
    { name: 'Half the recipients are offline', what: 'Push share rises to 50%.', design: vary(architecture, { links: [l('client', 'gw'), l('gw', 'chat'), l('chat', 'store', 0.5), l('chat', 'presence', 0.5), l('chat', 'push', 0.5)] }), expect: { bottleneck: 'push', saturated: true }, lesson: 'Push is sized for the usual offline share; batch or collapse notifications per conversation.' },
  ],
  exercises: [
    { task: 'A group of 256 receives 1 message. How many inbox writes, and how many encryptions with sender keys?', hint: 'Fan-out vs encryption.', check: '255 inbox writes (one per other member); one encryption of the message.' },
    { task: 'How does the client avoid showing a message twice after a retry?', hint: 'An id chosen before sending.', check: 'The client message id dedupes; the server returns the same sequence for a repeat.' },
  ],
};
