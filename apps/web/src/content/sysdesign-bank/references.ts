/**
 * Free public references for System Design bank items — facts only, collected without a browser
 * session (WebSearch / WebFetch), no text copied. These are *background* reading on the concept
 * each item practises, not the original problem: originals are credited separately on each
 * problem (`packages/engine-sysdesign/src/bank/credits.ts`).
 *
 * Fields: item (catalogue id), title of the reference, URL, what it covers, licence if shown, and
 * the date it was checked plus how. "checked" means the URL was returned by a search or fetched
 * by an automated reader on that date; no person has read the page. For the System Design
 * Primer only the README index headings were read, so `covers` is Odyssey's one-line reading of
 * a heading, not a summary of the section's body.
 */

export interface Reference {
  readonly items: ReadonlyArray<string>;
  readonly title: string;
  readonly url: string;
  readonly covers: string;
  /** As shown on the page, or null when not shown / not read. */
  readonly licence: string | null;
  readonly checked: string;
}

const SDP = 'https://github.com/donnemartin/system-design-primer';
const SDP_LICENCE = 'CC BY 4.0 (named in the README License section; LICENSE.txt itself not read)';
const SDP_CHECKED = '2026-12-07, README index fetched by an automated reader';

const sdp = (anchor: string, heading: string, items: ReadonlyArray<string>, covers: string): Reference => ({
  items,
  title: `The System Design Primer — ${heading}`,
  url: `${SDP}#${anchor}`,
  covers,
  licence: SDP_LICENCE,
  checked: SDP_CHECKED,
});

const ids = (...ns: number[]) => ns.map((n) => `sd-${String(n).padStart(3, '0')}`);
const range = (a: number, b: number) => ids(...Array.from({ length: b - a + 1 }, (_, i) => a + i));

export const REFERENCES: ReadonlyArray<Reference> = [
  sdp('performance-vs-scalability', 'Performance vs scalability', ids(4, 6), 'What scaling means and how a performance problem differs from a scalability problem.'),
  sdp('latency-vs-throughput', 'Latency vs throughput', ids(2, 6), 'The two measures Little’s Law and capacity planning relate.'),
  sdp('availability-vs-consistency', 'Availability vs consistency', ids(7, 84, 86), 'CAP theorem and the CP / AP choice under partition.'),
  sdp('consistency-patterns', 'Consistency patterns', ids(9, 71, 87, 88), 'Weak, eventual and strong consistency.'),
  sdp('availability-patterns', 'Availability patterns', ids(1, 3, 8, 17), 'Fail-over, replication, and availability in series and parallel.'),
  sdp('domain-name-system', 'Domain name system', ids(10, 12), 'How DNS resolution, record types and TTL caching work.'),
  sdp('content-delivery-network', 'Content delivery network', ids(13), 'Push and pull CDNs and their caching behaviour.'),
  sdp('load-balancer', 'Load balancer', range(17, 21), 'Load-balancing roles and routing methods.'),
  sdp('reverse-proxy-web-server', 'Reverse proxy (web server)', ids(15), 'What a reverse proxy does and how it differs from a load balancer.'),
  sdp('application-layer', 'Application layer', ids(112, 113, 114, 115, 116, 117), 'Microservices and service discovery.'),
  sdp('database', 'Database', range(46, 71), 'Replication, federation, sharding, denormalisation, SQL vs NoSQL.'),
  sdp('cache', 'Cache', ids(13, 44, 45), 'Where to cache and cache update strategies.'),
  sdp('asynchronism', 'Asynchronism', range(35, 43), 'Message queues, task queues and back pressure.'),
  sdp('communication', 'Communication', ids(16, 24, 26, 27, 28, 31), 'TCP, UDP, RPC and REST.'),
  sdp('security', 'Security', range(147, 150), 'A short list of security topics to study.'),
];
