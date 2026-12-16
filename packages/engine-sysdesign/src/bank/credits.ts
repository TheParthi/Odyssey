import type { Credit, SourceLink } from './types.js';

/**
 * Credits for the System Design problem bank.
 *
 * The owner's checklist (`System Design Practice Checklist`, labelled TakeUForward) gives each
 * problem a number, title, topics, difficulty and a Premium marker — no URLs. A web search on
 * 2026-12-07 found the same titles listed on AlgoMaster's System Design practice pages, which
 * suggests the problems may originate there. That is a finding from search results, not a
 * verified fact: no page below has been opened by a person, and ownership is not asserted.
 * Every problem therefore credits both, links only to pages a search actually returned, and
 * invents no per-problem URL.
 *
 * Odyssey's statements, scenarios, data, code and explanations are its own. None is copied
 * from either site.
 */

const FOUND = 'web search, 2026-12-07 (result listing only; page not opened)';

export const PRACTICE_LIST: SourceLink = {
  label: 'AlgoMaster — System Design Practice (a list where the same titles were found)',
  url: 'https://algomaster.io/practice/system-design',
  relation: 'list',
  foundBy: FOUND,
};

/**
 * AlgoMaster exercise pages a search returned, with the checklist numbers whose titles the
 * search results named on that page. Their grouping does not always match the checklist's
 * section headings (e.g. AlgoMaster's "API Fundamentals" page lists problems the checklist files
 * under "Caching"), so links are keyed by problem number, never by section. A number is listed
 * only when its title was named in the results; the rest of the page's contents is unchecked.
 */
const page = (label: string, url: string, numbers: ReadonlyArray<number>) => ({
  link: { label: `AlgoMaster — ${label} exercises`, url, relation: 'list' as const, foundBy: FOUND },
  numbers: new Set(numbers),
});

export const LIST_PAGES = [
  page('Core Concepts', 'https://algomaster.io/learn/system-design/core-concepts-exercises', [2, 4]),
  page('Networking', 'https://algomaster.io/learn/system-design/networking-exercises', [10, 11, 12]),
  page('Load Balancing', 'https://algomaster.io/learn/system-design/load-balancing-exercises', [17, 18, 19, 20, 21]),
  page('API Fundamentals', 'https://algomaster.io/learn/system-design/api-fundamentals-exercises', [22, 23, 26, 27, 29, 30, 34]),
  page('Caching', 'https://algomaster.io/learn/system-design/caching-exercises', [44, 45]),
];

/**
 * Per-problem pages a search returned with the exact title. Only these; no slug is guessed.
 * Source: the free-source dataset (apps/web/src/content/sysdesign-bank/source-dataset/sd-rows.json,
 * 2026-12-07), where each URL came back verbatim from a WebSearch limited to algomaster.io.
 * No Premium row's page was returned, so Premium rows have none.
 */
export const SAME_TITLE: Readonly<Record<number, string>> = {
  1: 'https://algomaster.io/practice/system-design/calculate-system-availability',
  2: 'https://algomaster.io/practice/system-design/solve-littles-law',
  3: 'https://algomaster.io/practice/system-design/plan-reliability-recovery-targets',
  4: 'https://algomaster.io/practice/system-design/calculate-amdahls-law-speedup',
  5: 'https://algomaster.io/practice/system-design/find-keys-reassigned-after-node-removal',
  6: 'https://algomaster.io/practice/system-design/analyze-capacity-bottlenecks',
  7: 'https://algomaster.io/practice/system-design/simulate-partition-quorums',
  8: 'https://algomaster.io/practice/system-design/audit-failure-domains',
  9: 'https://algomaster.io/practice/system-design/validate-session-consistency',
  10: 'https://algomaster.io/practice/system-design/resolve-dns-cname-chains',
  11: 'https://algomaster.io/practice/system-design/compute-the-internet-checksum',
  12: 'https://algomaster.io/practice/system-design/implement-a-dns-ttl-cache',
  13: 'https://algomaster.io/practice/system-design/evaluate-shared-http-cache-policy',
  14: 'https://algomaster.io/practice/system-design/perform-longest-prefix-route-lookup',
  26: 'https://algomaster.io/practice/system-design/analyze-graphql-query-cost',
  27: 'https://algomaster.io/practice/system-design/propagate-a-grpc-deadline',
  28: 'https://algomaster.io/practice/system-design/encode-a-protobuf-varint',
  29: 'https://algomaster.io/practice/system-design/design-a-sliding-window-log-rate-limiter',
  30: 'https://algomaster.io/practice/system-design/design-a-token-bucket-rate-limiter',
  44: 'https://algomaster.io/practice/system-design/apply-versioned-invalidation-events',
  45: 'https://algomaster.io/practice/system-design/coalesce-concurrent-cache-misses',
  17: 'https://algomaster.io/practice/system-design/drain-backends-without-dropping-work',
  18: 'https://algomaster.io/practice/system-design/balance-by-smoothed-latency',
  19: 'https://algomaster.io/practice/system-design/design-a-least-requests-load-balancer',
  22: 'https://algomaster.io/practice/system-design/deduplicate-idempotent-requests',
  23: 'https://algomaster.io/practice/system-design/validate-jwt-time-claims',
  24: 'https://algomaster.io/practice/system-design/route-api-gateway-method-templates',
  25: 'https://algomaster.io/practice/system-design/batch-graphql-dataloader-keys',
  35: 'https://algomaster.io/practice/system-design/classify-retry-outcomes',
  36: 'https://algomaster.io/practice/system-design/build-an-idempotent-consumer',
  37: 'https://algomaster.io/practice/system-design/apply-ordered-cdc-changes',
  38: 'https://algomaster.io/practice/system-design/resume-long-polling-with-a-cursor',
  39: 'https://algomaster.io/practice/system-design/design-a-delayed-priority-queue',
  40: 'https://algomaster.io/practice/system-design/simulate-a-queue-visibility-timeout',
  46: 'https://algomaster.io/practice/system-design/promote-a-key-during-a-b-tree-split',
  47: 'https://algomaster.io/practice/system-design/find-nearest-vectors-by-cosine-similarity',
  48: 'https://algomaster.io/practice/system-design/encode-time-series-timestamps',
  49: 'https://algomaster.io/practice/system-design/rank-documents-with-an-inverted-index',
  60: 'https://algomaster.io/practice/system-design/design-a-connection-pool-queue',
  61: 'https://algomaster.io/practice/system-design/merge-cross-shard-top-k-results',
  62: 'https://algomaster.io/practice/system-design/design-a-dictionary-encoder',
  63: 'https://algomaster.io/practice/system-design/calculate-hash-shard-load',
  64: 'https://algomaster.io/practice/system-design/page-with-a-compound-keyset-cursor',
  58: 'https://algomaster.io/practice/system-design/run-length-encode-data',
  59: 'https://algomaster.io/practice/system-design/match-a-composite-index-prefix',
  72: 'https://algomaster.io/practice/system-design/place-rack-aware-replicas',
  73: 'https://algomaster.io/practice/system-design/recover-a-missing-xor-block',
  74: 'https://algomaster.io/practice/system-design/analyze-erasure-coded-stripe-health',
  77: 'https://algomaster.io/practice/system-design/detect-missed-heartbeats',
  78: 'https://algomaster.io/practice/system-design/elect-a-leader-with-the-bully-rule',
  79: 'https://algomaster.io/practice/system-design/validate-fencing-tokens',
  80: 'https://algomaster.io/practice/system-design/merge-two-g-counters',
  81: 'https://algomaster.io/practice/system-design/simulate-gossip-rumor-spread',
  82: 'https://algomaster.io/practice/system-design/advance-a-lamport-logical-clock',
  83: 'https://algomaster.io/practice/system-design/elect-a-leader-on-the-majority-side',
  84: 'https://algomaster.io/practice/system-design/resolve-a-quorum-read',
  85: 'https://algomaster.io/practice/system-design/calculate-the-raft-commit-index',
  93: 'https://algomaster.io/practice/system-design/decide-a-two-phase-commit-outcome',
  94: 'https://algomaster.io/practice/system-design/select-events-for-an-outbox-relay',
  95: 'https://algomaster.io/practice/system-design/simulate-a-three-phase-commit-participant',
  96: 'https://algomaster.io/practice/system-design/detect-a-three-phase-commit-split-decision',
  97: 'https://algomaster.io/practice/system-design/audit-distributed-transaction-outcomes',
  98: 'https://algomaster.io/practice/system-design/advance-a-safe-outbox-checkpoint',
  104: 'https://algomaster.io/practice/system-design/estimate-frequencies-with-count-min-sketch',
  105: 'https://algomaster.io/practice/system-design/encode-a-geohash',
  106: 'https://algomaster.io/practice/system-design/merge-hyperloglog-sketches',
  107: 'https://algomaster.io/practice/system-design/count-quad-tree-quadrants',
  108: 'https://algomaster.io/practice/system-design/query-r-tree-bounding-boxes',
  109: 'https://algomaster.io/practice/system-design/find-count-min-sketch-heavy-hitters',
  112: 'https://algomaster.io/practice/system-design/compose-a-partial-bff-response',
  113: 'https://algomaster.io/practice/system-design/enforce-bulkhead-pool-admission',
  114: 'https://algomaster.io/practice/system-design/simulate-a-circuit-breaker',
  118: 'https://algomaster.io/practice/system-design/execute-an-etl-transform-pipeline',
  119: 'https://algomaster.io/practice/system-design/find-the-most-frequent-word-with-mapreduce',
  120: 'https://algomaster.io/practice/system-design/replay-cdc-into-a-materialized-view',
  127: 'https://algomaster.io/practice/system-design/evaluate-a-canary-release',
  128: 'https://algomaster.io/practice/system-design/build-sticky-feature-flag-buckets',
  129: 'https://algomaster.io/practice/system-design/audit-a-blue-green-cutover',
  130: 'https://algomaster.io/practice/system-design/analyze-canary-health-windows',
  134: 'https://algomaster.io/practice/system-design/deduplicate-alert-notifications',
  135: 'https://algomaster.io/practice/system-design/evaluate-duration-based-alerts',
  136: 'https://algomaster.io/practice/system-design/aggregate-histogram-buckets',
  137: 'https://algomaster.io/practice/system-design/calculate-nearest-rank-latency-percentiles',
  138: 'https://algomaster.io/practice/system-design/simulate-log-pipeline-backpressure',
  139: 'https://algomaster.io/practice/system-design/detect-structured-log-schema-drift',
  147: 'https://algomaster.io/practice/system-design/analyze-encryption-key-blast-radius',
  148: 'https://algomaster.io/practice/system-design/check-effective-rbac-permissions',
  149: 'https://algomaster.io/practice/system-design/enforce-rbac-separation-of-duty',
};

// `section` is kept in the signature for the credit text's callers; links never depend on it.
export function credit(number: number, title: string, _section: string): Credit {
  const links: SourceLink[] = [];
  const samePage = SAME_TITLE[number];
  if (samePage !== undefined) links.push({ label: `"${title}" — page with the same title`, url: samePage, relation: 'same-title', foundBy: FOUND });
  for (const p of LIST_PAGES) if (p.numbers.has(number)) links.push(p.link);
  links.push(PRACTICE_LIST);
  return {
    text:
      `"${title}" — problem ${String(number)} of the System Design Practice Checklist supplied by the owner ` +
      `(labelled TakeUForward). Many of the checklist's titles were found on AlgoMaster's System Design practice pages ` +
      `(this one only where a link below names it); the original problem belongs to its publisher. Odyssey's statement, data and solution are its own.`,
    links,
    opened: false,
    statementBasis: 'interpreted-from-title',
  };
}

/**
 * Credit for a Premium-marked row (owner rule 2026-12-07): no free source poses the same problem,
 * so Odyssey builds its own problem on the same topic from the free facts only — the title,
 * section and topics printed in the checklist. The Premium original has not been read and nothing
 * from it is used; the link points at the public list where its title appears.
 */
export function premiumCredit(number: number, title: string, _section: string): Credit {
  const links: SourceLink[] = [];
  for (const p of LIST_PAGES) if (p.numbers.has(number)) links.push(p.link);
  links.push(PRACTICE_LIST);
  return {
    text:
      `Odyssey original — inspired by the topic of AlgoMaster #${String(number)}, "${title}" ` +
      `(problem ${String(number)} of the System Design Practice Checklist supplied by the owner, labelled TakeUForward; marked Premium). ` +
      `Odyssey has not read that problem: only its free facts (title, section, topics) were used. The statement, data and solution here are ` +
      `Odyssey's own and may differ from the original, which belongs to its publisher.`,
    links,
    opened: false,
    statementBasis: 'odyssey-original-inspired-by-topic',
  };
}
