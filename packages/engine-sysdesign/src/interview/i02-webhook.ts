import { c, interviewCredit, l, q, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'producer',
  arrivalRate: 2000,
  components: [
    c('producer', 'client', 'Internal services emitting events', 1, 0),
    c('ingest', 'service', 'Event ingest API', 4, 1),
    c('queue', 'queue', 'Delivery queue (partitioned by endpoint)', 3, 0.1),
    c('workers', 'service', 'Delivery workers (concurrency slots)', 500, 200),
    c('log', 'database', 'Delivery attempt log', 4, 1),
  ],
  links: [l('producer', 'ingest'), l('ingest', 'queue'), q('queue', 'workers'), l('workers', 'log')],
};

export const i02: InterviewPrompt = {
  id: 'sdi-02',
  source: { label: 'I2', title: 'Design Webhook' },
  credit: interviewCredit('I2', 'Design Webhook', [
    { label: 'Educative — Webhook system design', url: 'https://www.educative.io/blog/webhook-system-design' },
    { label: 'techinterview.org — webhook delivery system', url: 'https://www.techinterview.org/post/3233474427/system-design-design-webhook-delivery-system-reliable-delivery-retry-dead-letter-queue-fan-out-rate-limiting-monitoring/' },
  ]),
  statement:
    'Design a webhook platform: customers register HTTPS endpoints and event types; when an event happens (payment succeeded, order shipped) the platform POSTs a signed payload to every subscribed endpoint, retrying failures for days without letting one broken customer slow everyone else down.',
  functional: ['Register, update and delete endpoints with event-type filters.', 'Deliver each event to every matching endpoint at least once, signed.', 'Retry failures with backoff; dead-letter after a limit; allow manual redelivery.', 'Show customers a delivery log with status codes and timings.'],
  nonFunctional: ['Events delivered within seconds in the normal case.', 'No event lost once accepted (durable before acknowledging the producer).', 'Isolation: a slow or failing endpoint must not delay others.', 'Horizontal scale to tens of thousands of deliveries per second.'],
  clarifying: [
    { question: 'Ordering guarantees?', assumption: 'Best-effort per endpoint; payloads carry sequence numbers and timestamps.' },
    { question: 'How long do we retry?', assumption: 'Up to 3 days with exponential backoff, then dead-letter.' },
    { question: 'Payload size?', assumption: 'Under 64 KB; larger data is fetched by the customer via API.' },
  ],
  capacity: {
    input: { users: 86_400, requestsPerUserPerDay: 1000, peakFactor: 2, bytesPerRequest: 1000 },
    expected: { averageRps: 1000, peakRps: 2000 },
    assumptions: ['86 400 active endpoints, 1 000 events each per day.', 'Peak is 2× average.', '~1 KB per attempt log row including payload hash and headers.'],
    derived: ['86.4 GB/day of attempt logs; keep 30 days ≈ 2.6 TB.', 'At 200 ms per delivery, 2 000/s needs ≈ 400 concurrent requests in flight (Little’s law).'],
  },
  api: [
    { method: 'POST', path: '/v1/endpoints { url, events[], secret? }', purpose: 'Customer registers an endpoint.' },
    { method: 'POST', path: '/internal/events { type, accountId, payload }', purpose: 'Producers publish events; 202 after durable enqueue.' },
    { method: 'POST', path: '/v1/deliveries/{id}/retry', purpose: 'Customer triggers manual redelivery.' },
  ],
  dataModel: [
    { entity: 'endpoint', fields: ['id', 'account_id', 'url', 'event_types', 'secret', 'status'], store: 'Relational database', why: 'Small, frequently joined with accounts, needs constraints.' },
    { entity: 'delivery_attempt', fields: ['delivery_id', 'attempt', 'status_code', 'latency_ms', 'next_retry_at'], store: 'Append-only wide-column / time-series store', why: 'High write volume, read by delivery id and time.' },
  ],
  architecture,
  components: [
    { id: 'producer', responsibility: 'Internal services that publish domain events.' },
    { id: 'ingest', responsibility: 'Validates, fans out to matching endpoints, enqueues durably, then acknowledges.' },
    { id: 'queue', responsibility: 'Durable queue partitioned by endpoint so each endpoint’s backlog is isolated.' },
    { id: 'workers', responsibility: 'Send signed HTTP POSTs with timeouts; schedule retries; enforce per-endpoint concurrency.' },
    { id: 'log', responsibility: 'Stores every attempt for the customer-facing delivery log.' },
  ],
  deepDives: [
    { topic: 'Isolation', design: 'Per-endpoint queues (or partitions) and a per-endpoint concurrency cap; endpoints that keep failing move to a slow lane.', tradeoff: 'More queues to manage, but one customer’s outage cannot starve the rest.' },
    { topic: 'Retries', design: 'Exponential backoff with jitter (1 s, 2 s, 4 s … capped at 1 h) and a dead-letter state after 3 days.', tradeoff: 'Long retry windows hold state; short ones lose events customers would have accepted later.' },
    { topic: 'Signing', design: 'HMAC-SHA256 of timestamp + body with a per-endpoint secret in a header; receivers reject stale timestamps.', tradeoff: 'Secret rotation needs a period with two valid secrets.' },
  ],
  flows: [
    { name: 'Publish and deliver', steps: ['Producer posts an event.', 'Ingest finds subscribed endpoints and writes one delivery per endpoint to the queue.', 'A worker takes a delivery, signs it and POSTs with a 10 s timeout.', 'A 2xx marks it delivered; anything else schedules a retry.'] },
    { name: 'Failure to dead letter', steps: ['Attempts keep failing with backoff.', 'After the retry window the delivery moves to dead-letter.', 'The customer is notified and can redeliver from the dashboard.'] },
  ],
  scaling: ['Scale workers by concurrency slots, since they mostly wait on the network.', 'Partition the queue by endpoint id; add partitions as endpoints grow.', 'Auto-disable endpoints failing for days to stop wasting capacity.'],
  reliability: [
    { failure: 'Customer endpoint slow (seconds per request)', handling: 'Short timeouts and per-endpoint concurrency caps.' },
    { failure: 'Worker crashes mid-delivery', handling: 'Queue visibility timeout redelivers; receivers dedupe by event id.' },
    { failure: 'Queue backlog after an outage', handling: 'Drain with rate limits per endpoint so recovering customers are not flooded.' },
  ],
  security: ['Sign every payload; publish the verification recipe.', 'Block private IP ranges and metadata endpoints to prevent SSRF.', 'Require HTTPS endpoints and store secrets encrypted.'],
  tradeoffs: [
    { decision: 'Delivery guarantee', chose: 'At-least-once with event ids', gaveUp: 'Exactly-once (impossible across an HTTP boundary without receiver cooperation).' },
    { decision: 'Queue layout', chose: 'Partition by endpoint', gaveUp: 'Simple single queue with global FIFO.' },
  ],
  alternatives: [
    { name: 'Customers poll an events API', tradeoff: 'No delivery infrastructure; higher latency and load from polling.' },
    { name: 'Managed event bus (customer subscribes)', tradeoff: 'Offloads delivery; ties customers to a vendor.' },
  ],
  evolution: [
    { change: 'Customers want guaranteed ordering', response: 'One in-flight delivery per endpoint with sequence numbers; lower throughput per endpoint.' },
    { change: 'Payloads become large', response: 'Send thin events with a URL to fetch the full object.' },
  ],
  rubric: [
    { dimension: 'Durability', weak: 'Acks the producer before storing.', solid: 'Durable queue before ack.', strong: 'Explains the outbox pattern on the producer side too.' },
    { dimension: 'Isolation', weak: 'One shared worker pool.', solid: 'Timeouts.', strong: 'Per-endpoint queues, concurrency caps and slow lanes.' },
    { dimension: 'Retries', weak: 'Immediate retries.', solid: 'Exponential backoff.', strong: 'Jitter, dead-lettering, redelivery and idempotency for receivers.' },
    { dimension: 'Security', weak: 'Plain POSTs.', solid: 'HMAC signatures.', strong: 'Replay protection, SSRF defence and secret rotation.' },
  ],
  experiments: [
    { name: 'A popular endpoint becomes slow', what: 'Deliveries take 2 s instead of 200 ms.', design: vary(architecture, { components: { workers: { serviceMs: 2000 } } }), expect: { bottleneck: 'workers', saturated: true }, lesson: 'Concurrency slots fill with waiting requests; without per-endpoint caps everyone queues behind the slow customer.' },
    { name: 'Peak doubles', what: 'Arrival rate 4 000/s.', design: vary(architecture, { arrivalRate: 4000 }), expect: { bottleneck: 'workers', saturated: true }, lesson: 'Workers saturate before ingest or the log: delivery concurrency is the capacity to plan.' },
  ],
  exercises: [
    { task: 'With 300 ms average delivery and 3 000 deliveries/s, how many concurrent requests must workers hold?', hint: 'Little’s law: L = λ × W.', check: '3 000 × 0.3 s = 900 in flight.' },
    { task: 'Design the retry schedule so a customer down for 6 hours still receives the event.', hint: 'Cap the backoff and count attempts.', check: 'E.g. backoff doubling from 1 s capped at 1 h, retrying for 72 h: the delivery after recovery happens within an hour.' },
  ],
};
