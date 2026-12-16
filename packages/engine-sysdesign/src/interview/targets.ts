/**
 * Checkable targets for the 18 interview prompts (plan SD-2).
 *
 * Each prompt gets the numbers `check()` judges a design against, and a sentence per number saying
 * where it came from: the prompt's own text, or an assumption Odyssey states as one. Each prompt
 * also gets one deliberately broken copy of its reference design with a single realistic mistake,
 * and the targets that mistake must break, so `targets.conformance.test.ts` can prove both that the
 * reference passes and that the targets can fail.
 *
 * Rules used for every prompt:
 * - peakRps is the prompt's own `capacity.expected.peakRps`.
 * - The model reports EXPECTED (mean) latency, not p99. Where a prompt states a p99, that number is
 *   used as the ceiling for the mean, which is lenient; the `why` says so.
 * - monthlyCost is the reference design's cost from `evaluate()` with the default unit costs,
 *   × 1.5, rounded up to the next 1 000 illustrative units.
 * - Capabilities name only component kinds present in the reference design, and only when the
 *   prompt's functional or non-functional text clearly needs them.
 *
 * Every figure is `modelled`, like the rest of this package: none predicts a real system.
 */

import type { Targets, Verdict } from '../check.js';
import type { Component, Design, Link } from '../model.js';
import { i01 } from './i01-url-shortener.js';
import { i02 } from './i02-webhook.js';
import { i03 } from './i03-google-docs.js';
import { i04 } from './i04-top-k-songs.js';
import { i05 } from './i05-yelp.js';
import { i06 } from './i06-rate-limiter.js';
import { i07 } from './i07-pastebin.js';
import { i08 } from './i08-realtime-monitoring.js';
import { i09 } from './i09-typeahead.js';
import { i10 } from './i10-comment-system.js';
import { i11 } from './i11-twitter.js';
import { i12 } from './i12-whatsapp.js';
import { i13 } from './i13-dropbox.js';
import { i14 } from './i14-youtube.js';
import { i15 } from './i15-uber.js';
import { i16 } from './i16-google-maps.js';
import { i17 } from './i17-ticketmaster.js';
import { i18 } from './i18-netflix.js';
import { l, vary } from './types.js';

export interface PromptTargets {
  readonly targets: Targets;
  readonly why: { readonly peak: string; readonly latency: string; readonly availability: string; readonly cost: string };
  readonly brokenVariant: {
    readonly name: string;
    readonly what: string;
    readonly design: Design;
    /** Verdict targets this single mistake makes 'not-met' at the prompt's peak. */
    readonly fails: ReadonlyArray<Verdict['target']>;
  };
}

/**
 * A target the prompt states that its reference design cannot meet under the model, kept as stated
 * and skipped by the conformance test with this reason. Empty: every reference meets its targets.
 */
export const KNOWN_GAPS: ReadonlyArray<{ readonly id: string; readonly target: Verdict['target']; readonly reason: string }> = [];

const PEAK = "the prompt's own capacity plan (capacity.expected.peakRps).";
const cost = (ref: number, ceiling: number): string =>
  `Reference design costs ${String(ref)} illustrative units a month (evaluate() with the default unit costs); ceiling is that × 1.5, rounded up to ${String(ceiling)}.`;
const MEAN = 'The model reports expected (mean) latency, so the stated p99 is used as a ceiling for the mean, which is lenient.';

/** A copy of `d` without component `id`, with `links` replacing the design's links. */
const without = (d: Design, id: string, links: ReadonlyArray<Link>): Design => ({
  ...d,
  components: d.components.filter((x) => x.id !== id),
  links,
});

/** A copy of `d` with every non-client component's replicas multiplied by `factor`. */
const scaleAll = (d: Design, factor: number): Design => ({
  ...d,
  components: d.components.map((x): Component => (x.kind === 'client' ? x : { ...x, replicas: x.replicas * factor })),
});

export const INTERVIEW_TARGETS: Readonly<Record<string, PromptTargets>> = {
  'sdi-01': {
    targets: {
      peakRps: 4000,
      latencyMs: 50,
      availability: 0.9999,
      monthlyCost: 5000,
      capabilities: [{ kind: 'database', why: 'an issued code is never lost or reassigned, so links need durable storage' }],
    },
    why: {
      peak: `4 000 requests/second, from ${PEAK}`,
      latency: `Stated: "Redirect p99 under 50 ms at the edge region". ${MEAN}`,
      availability: 'Stated: "99.99% availability for redirects" → 0.9999.',
      cost: cost(3320, 5000),
    },
    brokenVariant: {
      name: 'One load balancer',
      what: 'The load balancer runs as a single instance instead of two. It still has the capacity, but every redirect now depends on one box at 99.9%.',
      design: vary(i01.architecture, { components: { lb: { replicas: 1 } } }),
      fails: ['availability'],
    },
  },
  'sdi-02': {
    targets: {
      peakRps: 2000,
      latencyMs: 5000,
      availability: 0.999,
      monthlyCost: 56000,
      capabilities: [
        { kind: 'queue', why: 'no event is lost once accepted and a slow endpoint must not delay others, so accepted events wait in a durable queue' },
        { kind: 'database', why: 'customers see a delivery log with status codes and timings' },
      ],
    },
    why: {
      peak: `2 000 events/second, from ${PEAK}`,
      latency: 'Stated only as "events delivered within seconds in the normal case". The queue to the delivery workers is asynchronous (decided by d-user-b1 for the owner, as the lesson teaches: 202 after durable enqueue), so the checked latency is accept-to-enqueue and delivery speed shows as worker utilisation and backlog. The 5 000 ms budget is kept, which is lenient for an acknowledgement.',
      availability: "Not stated in the prompt; Odyssey's assumption: 99.9% for accepting and delivering an event.",
      cost: cost(37150, 56000),
    },
    brokenVariant: {
      name: 'Delivery workers cannot keep up',
      what: 'Only 300 delivery workers instead of 500. Each takes 200 ms per delivery (5 a second), so they take 1 500 of the 2 000 events arriving each second and the delivery queue grows by 500 a second.',
      design: vary(i02.architecture, { components: { workers: { replicas: 300 } } }),
      // The consumers sit behind an asynchronous queue, so their overload shows as backlog, not request latency.
      fails: ['capacity', 'backlog'],
    },
  },
  'sdi-03': {
    targets: {
      peakRps: 20000,
      latencyMs: 200,
      availability: 0.999,
      monthlyCost: 10000,
      capabilities: [
        { kind: 'queue', why: 'convergence and no acknowledged edit lost need one ordered, durable log of operations per document' },
        { kind: 'database', why: 'version history and restore need stored snapshots' },
      ],
    },
    why: {
      peak: `20 000 operations/second, from ${PEAK}`,
      latency: 'Stated: "Edits visible to collaborators within ~200 ms" → 200 ms for the modelled edit path.',
      availability: "Not stated in the prompt; Odyssey's assumption: 99.9% for accepting an edit.",
      cost: cost(6240, 10000),
    },
    brokenVariant: {
      name: 'Too few collaboration servers',
      what: '40 collaboration servers instead of 50. Each serves 500 operations/second, so 40 serve exactly the 20 000 peak with nothing to spare.',
      design: vary(i03.architecture, { components: { collab: { replicas: 40 } } }),
      fails: ['capacity', 'latency'],
    },
  },
  'sdi-04': {
    targets: {
      peakRps: 50000,
      latencyMs: 100,
      availability: 0.999,
      monthlyCost: 6000,
      capabilities: [
        { kind: 'queue', why: 'tens of thousands of play events a second at peak are buffered in a stream before counting' },
        { kind: 'database', why: 'past charts are kept for history' },
      ],
    },
    why: {
      peak: `50 000 play events/second, from ${PEAK}`,
      latency: "Not stated in the prompt (charts may be a minute stale, which is freshness, not request time); Odyssey's assumption: 100 ms to accept one play event.",
      availability: "Not stated in the prompt; Odyssey's assumption: 99.9% for accepting play events.",
      cost: cost(3700, 6000),
    },
    brokenVariant: {
      name: 'Everything doubled "to be safe"',
      what: 'Every tier runs twice the instances the peak needs. Nothing breaks, but the design costs 7 400 units against a 6 000 ceiling.',
      design: scaleAll(i04.architecture, 2),
      fails: ['cost'],
    },
  },
  'sdi-05': {
    targets: {
      peakRps: 10000,
      latencyMs: 200,
      availability: 0.9999,
      monthlyCost: 20000,
      capabilities: [
        { kind: 'cache', why: 'reads are about 100 searches per write, so repeated searches are answered from a cache' },
        { kind: 'database', why: 'about 200 M businesses with reviews are stored and searched by location' },
      ],
    },
    why: {
      peak: `10 000 searches/second, from ${PEAK}`,
      latency: `Stated: "Search p99 under 200 ms". ${MEAN}`,
      availability: 'Stated only as "highly available reads"; Odyssey reads that as 99.99%.',
      cost: cost(13120, 20000),
    },
    brokenVariant: {
      name: 'One load balancer',
      what: 'A single load balancer instead of two. It serves 10 000 requests/second, exactly the peak, and it is a single point of failure.',
      design: vary(i05.architecture, { components: { lb: { replicas: 1 } } }),
      fails: ['capacity', 'latency', 'availability'],
    },
  },
  'sdi-06': {
    targets: {
      peakRps: 100000,
      latencyMs: 50,
      availability: 0.9999,
      monthlyCost: 72000,
      capabilities: [{ kind: 'cache', why: 'limits are accurate within a few percent across servers, so counters live in one shared in-memory store' }],
      // Decided by d-user-b1 for the owner (2026-12-08): the prompt's 2 ms is split over the
      // components the limiter adds; the edge gateway is excluded because it runs with or without a limiter.
      componentBudgets: [
        { component: 'limiter', ms: 1.5, why: "Assumed — Odyssey's budget: the middleware does one counter round trip and a comparison, so it gets most of the 2 ms the prompt allows." },
        { component: 'counters', ms: 0.5, why: "Assumed — Odyssey's budget: one in-memory increment on a sharded store; the rest of the 2 ms." },
      ],
    },
    why: {
      peak: `100 000 requests/second, from ${PEAK}`,
      latency: 'The prompt states "< 2 ms added latency at p99" for the limiter alone. That rule is checked through per-component budgets for the limiter (1.5 ms) and the counter store (0.5 ms), which add up to the 2 ms (decided by d-user-b1 for the owner; the mean is used as the p99 ceiling, which is lenient). The whole request, including the protected API, has Odyssey\'s assumed 50 ms end-to-end budget.',
      availability: 'Stated only as "highly available: limiter failure must not take the API down"; Odyssey reads that as 99.99%.',
      cost: cost(47920, 72000),
    },
    brokenVariant: {
      name: 'Counter store too small',
      what: '10 counter nodes instead of 16. Each serves 10 000 increments/second, so 10 serve exactly the 100 000 peak and the counter store saturates.',
      design: vary(i06.architecture, { components: { counters: { replicas: 10 } } }),
      fails: ['capacity', 'latency', 'component-latency'],
    },
  },
  'sdi-07': {
    targets: {
      peakRps: 2000,
      latencyMs: 100,
      availability: 0.999,
      monthlyCost: 11000,
      capabilities: [{ kind: 'database', why: 'pastes are durable until expiry' }],
    },
    why: {
      peak: `2 000 requests/second, from ${PEAK}`,
      latency: `Stated: "Read p99 under 100 ms for small pastes". ${MEAN}`,
      availability: "Not stated in the prompt; Odyssey's assumption: 99.9% for reads.",
      cost: cost(7040, 11000),
    },
    brokenVariant: {
      name: 'No cache',
      what: 'Every read goes to the metadata store and the paste store. The paste store serves 500 reads/second and now receives 2 000.',
      design: without(i07.architecture, 'cache', [l('client', 'lb'), l('lb', 'app'), l('app', 'blob'), l('app', 'meta')]),
      fails: ['capacity', 'latency'],
    },
  },
  'sdi-08': {
    targets: {
      peakRps: 200000,
      latencyMs: 50,
      availability: 0.9999,
      monthlyCost: 23000,
      capabilities: [
        { kind: 'queue', why: 'ingest must survive bursts and never block applications, so samples land in a buffer first' },
        { kind: 'database', why: 'samples are downsampled and history is retained' },
      ],
    },
    why: {
      peak: `200 000 samples/second, from ${PEAK}`,
      latency: "Not stated for ingest (the prompt states 60 s to alert and 2 s for dashboards, neither of which is the modelled ingest path); Odyssey's assumption: 50 ms to accept a sample.",
      availability: 'Stated only as "monitoring must stay up when production is down"; Odyssey reads that as 99.99%.',
      cost: cost(15200, 23000),
    },
    brokenVariant: {
      name: 'No ingest buffer',
      what: 'The ingest tier writes straight to the writers with no buffer in between, so a burst or a slow database pushes back onto the applications.',
      design: without(i08.architecture, 'buffer', [l('agents', 'ingest'), l('ingest', 'writers'), l('writers', 'tsdb')]),
      fails: ['capability'],
    },
  },
  'sdi-09': {
    targets: {
      peakRps: 50000,
      latencyMs: 50,
      availability: 0.9999,
      monthlyCost: 9000,
      capabilities: [{ kind: 'cache', why: 'a very high read rate of the same prefixes is answered from a cache' }],
    },
    why: {
      peak: `50 000 prefix lookups/second, from ${PEAK}`,
      latency: `Stated: "p99 under 50 ms end to end". ${MEAN}`,
      availability: 'Stated only as "highly available"; Odyssey reads that as 99.99%.',
      cost: cost(5350, 9000),
    },
    brokenVariant: {
      name: 'No prefix cache',
      what: 'Every keystroke goes to the trie servers. They serve 12 500 lookups/second and now receive 50 000.',
      design: without(i09.architecture, 'cache', [l('client', 'gw'), l('gw', 'trie')]),
      fails: ['capacity', 'latency', 'capability'],
    },
  },
  'sdi-10': {
    targets: {
      peakRps: 20000,
      latencyMs: 200,
      availability: 0.999,
      monthlyCost: 18000,
      capabilities: [
        { kind: 'database', why: 'comments and replies are posted and stored' },
        { kind: 'queue', why: 'parent authors are notified of replies without delaying the post' },
      ],
    },
    why: {
      peak: `20 000 requests/second, from ${PEAK}`,
      latency: 'Stated: "First page of a thread in under 200 ms" → 200 ms.',
      availability: "Not stated in the prompt; Odyssey's assumption: 99.9%.",
      cost: cost(11520, 18000),
    },
    brokenVariant: {
      name: 'Cache too small for hot threads',
      what: 'The thread cache answers 50% of reads instead of 85%, so the comment store receives 10 000 reads/second against about 4 670 it can serve.',
      design: vary(i10.architecture, {
        components: { cache: { hitRate: 0.5 } },
        links: i10.architecture.links.map((x) => (x.from === 'cache' && x.to === 'db' ? { ...x, share: 0.5 } : x)),
      }),
      fails: ['capacity', 'latency'],
    },
  },
  'sdi-11': {
    targets: {
      peakRps: 100000,
      latencyMs: 200,
      availability: 0.9999,
      monthlyCost: 55000,
      capabilities: [
        { kind: 'cache', why: 'the home timeline is read about 20 times per write and must load under 200 ms' },
        { kind: 'queue', why: 'a new tweet reaches followers within seconds through fan-out off the posting path' },
        { kind: 'database', why: 'tweets are posted and stored' },
      ],
    },
    why: {
      peak: `100 000 requests/second, from ${PEAK}`,
      latency: `Stated: "Home timeline p99 under 200 ms". ${MEAN}`,
      availability: 'Stated only as "highly available"; Odyssey reads that as 99.99%.',
      cost: cost(36360, 55000),
    },
    brokenVariant: {
      name: 'Fan-out workers cannot keep up',
      what: '20 fan-out workers instead of 40. They take 4 000 tweets/second and 5 000 arrive, so the tweet-event queue grows by 1 000 a second.',
      design: vary(i11.architecture, { components: { fanout: { replicas: 20 } } }),
      // The consumers sit behind an asynchronous queue, so their overload shows as backlog, not request latency.
      fails: ['capacity', 'backlog'],
    },
  },
  'sdi-12': {
    targets: {
      peakRps: 300000,
      latencyMs: 500,
      availability: 0.9999,
      monthlyCost: 91000,
      capabilities: [
        { kind: 'database', why: 'no message loss, and queued messages are delivered when a user reconnects' },
        { kind: 'cache', why: 'online status and last seen are read and written constantly' },
      ],
    },
    why: {
      peak: `300 000 messages/second, from ${PEAK}`,
      latency: 'Stated: "Delivery under 500 ms when both are online" → 500 ms.',
      availability: 'Not stated as a number; Odyssey\'s assumption from "no message loss": 99.99%.',
      cost: cost(60300, 91000),
    },
    brokenVariant: {
      name: 'Chat servers sized for the average',
      what: '100 chat servers instead of 150. They serve 250 000 messages/second and 300 000 arrive at peak.',
      design: vary(i12.architecture, { components: { chat: { replicas: 100 } } }),
      fails: ['capacity', 'latency'],
    },
  },
  'sdi-13': {
    targets: {
      peakRps: 40000,
      latencyMs: 200,
      availability: 0.999,
      monthlyCost: 44000,
      capabilities: [{ kind: 'database', why: 'a file is never lost once the upload is acknowledged, and versions are kept' }],
    },
    why: {
      peak: `40 000 requests/second, from ${PEAK}`,
      latency: "Not stated for a request (only that changes reach other devices within seconds); Odyssey's assumption: 200 ms for a metadata or chunk request.",
      availability: "Not stated in the prompt; Odyssey's assumption: 99.9%.",
      cost: cost(29150, 44000),
    },
    brokenVariant: {
      name: 'Block store too small',
      what: '30 block-store nodes instead of 40. They serve 3 750 chunk writes/second and 4 000 arrive.',
      design: vary(i13.architecture, { components: { blob: { replicas: 30 } } }),
      fails: ['capacity', 'latency'],
    },
  },
  'sdi-14': {
    targets: {
      peakRps: 200000,
      latencyMs: 2000,
      availability: 0.999,
      monthlyCost: 76000,
      capabilities: [
        { kind: 'cache', why: 'very read-heavy metadata and view traffic is answered from a cache' },
        { kind: 'database', why: 'uploads are never lost and metadata is stored' },
      ],
    },
    why: {
      peak: `200 000 requests/second, from ${PEAK}`,
      latency: 'Stated: "Playback starts in under 2 s" → 2 000 ms for the modelled request path.',
      availability: "Not stated in the prompt; Odyssey's assumption: 99.9%.",
      cost: cost(50300, 76000),
    },
    brokenVariant: {
      name: 'Transcoders cannot keep up',
      what: '100 transcoders instead of 200. Each takes 800 ms per job, so they take 125 jobs/second and 200 arrive; uploads wait in the transcode queue, which grows by 75 a second.',
      design: vary(i14.architecture, { components: { transcode: { replicas: 100 } } }),
      // The consumers sit behind an asynchronous queue, so their overload shows as backlog, not request latency.
      fails: ['capacity', 'backlog'],
    },
  },
  'sdi-15': {
    targets: {
      peakRps: 150000,
      latencyMs: 10000,
      availability: 0.9999,
      monthlyCost: 26000,
      capabilities: [
        { kind: 'cache', why: 'driver locations are updated at a very high rate and searched by nearness' },
        { kind: 'database', why: 'a driver is never assigned to two trips, so trips need a consistent store' },
      ],
    },
    why: {
      peak: `150 000 requests/second, from ${PEAK}`,
      latency: 'Stated: "Match within ~10 s" → 10 000 ms. Very lenient for the modelled path, which does not include the driver accepting.',
      availability: 'Stated only as "available across city-level failures"; Odyssey reads that as 99.99%.',
      cost: cost(17100, 26000),
    },
    brokenVariant: {
      name: 'Geo index too small',
      what: '20 geo-index nodes instead of 30. They serve 133 000 lookups/second and 150 000 arrive.',
      design: vary(i15.architecture, { components: { geo: { replicas: 20 } } }),
      fails: ['capacity', 'latency'],
    },
  },
  'sdi-16': {
    targets: {
      peakRps: 100000,
      latencyMs: 200,
      availability: 0.999,
      monthlyCost: 49000,
      capabilities: [{ kind: 'cache', why: 'map tiles load in under 200 ms, so tiles are served from a cache' }],
    },
    why: {
      peak: `100 000 requests/second, from ${PEAK}`,
      latency: 'Stated: "Map tiles load in under 200 ms" (routes have 1 s); the stricter 200 ms is used for the whole mix.',
      availability: "Not stated in the prompt; Odyssey's assumption: 99.9%.",
      cost: cost(32540, 49000),
    },
    brokenVariant: {
      name: 'Too few routing servers',
      what: '200 routing servers instead of 300. Each serves about 67 routes/second, so they take 13 300 and 15 000 arrive.',
      design: vary(i16.architecture, { components: { route: { replicas: 200 } } }),
      fails: ['capacity', 'latency'],
    },
  },
  'sdi-17': {
    targets: {
      peakRps: 20000,
      latencyMs: 200,
      availability: 0.999,
      monthlyCost: 18000,
      capabilities: [
        { kind: 'database', why: 'a seat is never sold twice, so bookings need a transactional store' },
        { kind: 'cache', why: 'browsing stays fast during spikes, so event and seat-map reads are cached' },
      ],
    },
    why: {
      peak: `20 000 requests/second, from ${PEAK}`,
      latency: "Not stated as a number (\"browsing stays fast during spikes\"); Odyssey's assumption: 200 ms.",
      availability: "Not stated in the prompt; Odyssey's assumption: 99.9%.",
      cost: cost(11680, 18000),
    },
    brokenVariant: {
      name: 'No browse cache',
      what: 'Every browse goes to the event store. It serves about 1 670 reads/second and now receives 18 000.',
      design: without(i17.architecture, 'cache', i17.architecture.links.flatMap((x) => (x.from === 'browse' && x.to === 'cache' ? [l('browse', 'eventdb')] : x.from === 'cache' ? [] : [x]))),
      fails: ['capacity', 'latency'],
    },
  },
  'sdi-18': {
    targets: {
      peakRps: 150000,
      latencyMs: 2000,
      availability: 0.9999,
      monthlyCost: 41000,
      // Decided by d-user-b1 for the owner (2026-12-08): the reference now has the CDN the text requires.
      capabilities: [{ kind: 'cdn', why: 'video bytes are served from caches inside or near ISPs, not from the origin' }],
    },
    why: {
      peak: `150 000 requests/second, from ${PEAK}`,
      latency: 'Stated: "Playback starts in under 2 s" → 2 000 ms for the modelled request path.',
      availability: 'Stated only as "very high availability during evening peaks"; Odyssey reads that as 99.99%.',
      cost: cost(27300, 41000),
    },
    brokenVariant: {
      name: 'Recommendation cache too small',
      what: 'The row cache answers 80% of requests instead of 95%, so the recommender receives 18 000 requests/second against 6 000 it can serve.',
      design: vary(i18.architecture, {
        components: { recocache: { hitRate: 0.8 } },
        links: i18.architecture.links.map((x) => (x.from === 'recocache' && x.to === 'reco' ? { ...x, share: 0.2 } : x)),
      }),
      fails: ['capacity', 'latency'],
    },
  },
};
