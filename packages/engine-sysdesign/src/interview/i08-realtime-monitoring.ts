import { c, interviewCredit, l, q, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'agents',
  arrivalRate: 200000,
  components: [
    c('agents', 'client', 'Host agents pushing metrics', 1, 0),
    c('ingest', 'gateway', 'Ingest gateway', 10, 0.02),
    c('buffer', 'queue', 'Ingest buffer (partitioned log)', 20, 0.05),
    c('writers', 'service', 'TSDB writers (compress + index)', 40, 0.15),
    c('tsdb', 'database', 'Time-series storage nodes', 25, 0.08),
  ],
  links: [l('agents', 'ingest'), l('ingest', 'buffer'), q('buffer', 'writers'), l('writers', 'tsdb')],
};

export const i08: InterviewPrompt = {
  id: 'sdi-08',
  source: { label: 'I8', title: 'Design Realtime Monitoring System' },
  credit: interviewCredit('I8', 'Design Realtime Monitoring System', [
    { label: 'techinterview.org — monitoring and alerting system', url: 'https://www.techinterview.org/post/3233460065/design-a-monitoring-and-alerting-system/' },
    { label: 'everoot notes — metrics monitoring and alerting (Alex Xu ch. 20)', url: 'https://everoot.github.io/Blog/System%20Design/System%20Design%20-%20Alex%20Xu/Chapter%2020%20Metrics%20Monitoring%20and%20Alerting%20System' },
  ]),
  statement:
    'Design a real-time monitoring system: agents on a million servers send CPU, memory, request and error metrics every few seconds; engineers see live dashboards and get alerted within a minute when something breaks, and history is kept for a year at lower resolution.',
  functional: ['Ingest labelled metric samples from agents.', 'Query series by name and labels over time ranges (dashboards).', 'Evaluate alert rules continuously and notify.', 'Downsample and retain history.'],
  nonFunctional: ['Alert within 60 s of a condition.', 'Ingest must survive bursts and never block applications.', 'Dashboards over 24 h load in under 2 s.', 'Monitoring must stay up when production is down.'],
  clarifying: [
    { question: 'Push or pull?', assumption: 'Agents push to an ingest tier (works across networks); pull is an alternative.' },
    { question: 'Resolution and retention?', assumption: '10 s raw for 7 days, 1 min for 30 days, 1 h for 1 year.' },
    { question: 'Logs and traces too?', assumption: 'No; metrics only.' },
  ],
  capacity: {
    input: { users: 1_728_000, requestsPerUserPerDay: 10000, peakFactor: 1, bytesPerRequest: 2 },
    expected: { averageRps: 200000, peakRps: 200000 },
    assumptions: ['1.728 M hosts, 10 000 samples each per day (≈ one sample every 8.6 s, e.g. 7 series scraped once a minute, sent in batches).', 'Flat load: agents push on a timer, so peak ≈ average.', '~2 B per sample after time-series compression.'],
    derived: ['17.28 B samples/day ≈ 34.6 GB/day compressed raw; 7 days ≈ 242 GB.', 'Series count (cardinality) — not sample rate — drives index memory.'],
  },
  api: [
    { method: 'POST', path: '/v1/write (batched samples)', purpose: 'Agent push.' },
    { method: 'GET', path: '/v1/query?expr&start&end&step', purpose: 'Dashboard queries.' },
    { method: 'PUT', path: '/v1/alerts/{id} { expr, for, labels, receivers }', purpose: 'Alert rules.' },
  ],
  dataModel: [
    { entity: 'series', fields: ['series_id', 'metric', 'labels{}'], store: 'Inverted index (label → series ids) in memory + disk', why: 'Label matching must be fast.' },
    { entity: 'chunk', fields: ['series_id', 'start', 'end', 'compressed samples'], store: 'Time-partitioned blocks on local disk, then object storage', why: 'Append-heavy, read by time range.' },
  ],
  architecture,
  components: [
    { id: 'agents', responsibility: 'Collect host and app metrics; batch and push; buffer locally when ingest is down.' },
    { id: 'ingest', responsibility: 'Authenticates, validates, applies cardinality limits, routes by series hash.' },
    { id: 'buffer', responsibility: 'Absorbs bursts and decouples agents from storage.' },
    { id: 'writers', responsibility: 'Build compressed chunks in memory, update the label index, flush blocks.' },
    { id: 'tsdb', responsibility: 'Store blocks; serve range queries; downsample and compact.' },
  ],
  deepDives: [
    { topic: 'Compression', design: 'Delta-of-delta timestamps and XOR-encoded floats in chunks of ~2 h.', tradeoff: 'Great ratios for regular series; random access inside a chunk needs decoding.' },
    { topic: 'Alerting', design: 'Rule evaluators query recent data every 15–30 s; “for: 2m” requires the condition to hold before firing; notifications deduplicated and grouped.', tradeoff: 'Shorter intervals catch problems faster but cost query load.' },
    { topic: 'Cardinality', design: 'Per-tenant series limits at ingest; reject new series beyond the budget.', tradeoff: 'Protects the system; may drop a team’s new metric until fixed.' },
  ],
  flows: [
    { name: 'Write', steps: ['Agent batches samples and pushes.', 'Ingest routes by series hash into the buffer.', 'Writer appends to in-memory chunks and the write-ahead log.', 'Every 2 h chunks are flushed as an immutable block.'] },
    { name: 'Alert', steps: ['Evaluator runs the rule query.', 'Condition true for the configured duration → firing.', 'Notifier groups, deduplicates and pages on-call.'] },
  ],
  scaling: ['Shard series by hash across writers and storage nodes.', 'Downsample old data; move old blocks to object storage.', 'Query fan-out with per-shard partial aggregation.', 'Run monitoring in a separate failure domain from production.'],
  reliability: [
    { failure: 'Ingest outage', handling: 'Agents buffer locally and replay; buffer log replays to writers.' },
    { failure: 'Writer crash', handling: 'Replay its WAL on restart; replicate samples to two writers.' },
    { failure: 'Alerting pipeline silent', handling: 'A dead-man’s-switch alert that must always fire, checked by an external system.' },
  ],
  security: ['Per-tenant auth tokens for writes and queries.', 'Labels must not carry secrets or personal data; scrub at ingest.'],
  tradeoffs: [
    { decision: 'Push vs pull', chose: 'Push via ingest', gaveUp: 'Pull’s built-in liveness detection (missing scrape = down).' },
    { decision: 'Resolution', chose: 'Downsampled history', gaveUp: 'Raw data for a year.' },
  ],
  alternatives: [
    { name: 'Pull-based scraping', tradeoff: 'Simple targets and health signal; needs network reachability to every host.' },
    { name: 'General-purpose columnar database', tradeoff: 'Flexible SQL; less efficient for high-rate numeric series.' },
  ],
  evolution: [
    { change: 'Multi-tenant SaaS', response: 'Tenant ids in every series, quotas and isolated query limits.' },
    { change: 'Anomaly detection', response: 'Streaming jobs reading the buffer, emitting alerts as series.' },
  ],
  rubric: [
    { dimension: 'Write path', weak: 'Insert each sample into SQL.', solid: 'Batched writes to a TSDB.', strong: 'Buffering, sharding, compression and WAL.' },
    { dimension: 'Data model', weak: 'Unclear series identity.', solid: 'Metric + labels.', strong: 'Cardinality as the main scaling risk, with limits.' },
    { dimension: 'Alerting', weak: 'Threshold check on write.', solid: 'Rule evaluation loop.', strong: 'For-durations, grouping, dedup, dead-man’s switch.' },
    { dimension: 'Retention', weak: 'Keep everything.', solid: 'TTL.', strong: 'Tiered downsampling and object storage.' },
  ],
  experiments: [
    { name: 'Label explosion: 5× samples', what: 'A deploy adds a request-id label; arrival 1 000 000/s.', design: vary(architecture, { arrivalRate: 1000000 }), expect: { bottleneck: 'writers', saturated: true }, lesson: 'Every tier saturates, writers first: cardinality limits at ingest are the defence.' },
    { name: 'No compression on the write path', what: 'Storage work per sample rises to 0.4 ms.', design: vary(architecture, { components: { tsdb: { serviceMs: 0.4 } } }), expect: { bottleneck: 'tsdb', saturated: true }, lesson: 'Compression is not only about disk; it is what lets storage keep up.' },
  ],
  exercises: [
    { task: 'How many active series do 1 M hosts with 100 series each create, and how much index memory at 1 KB per series?', hint: 'Multiply.', check: '100 M series ≈ 100 GB of index — shard it.' },
    { task: 'Write an alert rule that fires only if the error rate stays above 5% for 2 minutes.', hint: 'Use a ratio of rates and a for-clause.', check: 'rate(errors[1m]) / rate(requests[1m]) > 0.05, for: 2m.' },
  ],
};
