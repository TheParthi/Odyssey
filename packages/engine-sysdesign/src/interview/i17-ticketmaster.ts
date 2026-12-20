import { c, interviewCredit, l, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 20000,
  components: [
    c('client', 'client', 'Fans', 1, 0),
    c('gw', 'gateway', 'API gateway', 10, 0.1),
    c('browse', 'service', 'Event and seat-map service', 40, 1.5),
    c('cache', 'cache', 'Event page cache', 10, 0.3, 0.95),
    c('eventdb', 'database', 'Event database', 5, 3),
    c('booking', 'service', 'Booking service', 10, 3),
    c('locks', 'cache', 'Seat hold store (TTL)', 4, 0.5),
    c('bookingdb', 'database', 'Booking database', 8, 5),
    c('payments', 'service', 'Payment gateway client', 10, 15),
  ],
  links: [l('client', 'gw'), l('gw', 'browse', 0.9), l('gw', 'booking', 0.1), l('browse', 'cache'), l('cache', 'eventdb', 0.05), l('booking', 'locks'), l('booking', 'bookingdb', 0.5), l('booking', 'payments', 0.25)],
};

export const i17: InterviewPrompt = {
  id: 'sdi-17',
  source: { label: 'I17', title: 'Design TicketMaster' },
  credit: interviewCredit('I17', 'Design TicketMaster', [
    { label: 'Hello Interview — Ticketmaster', url: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/ticketmaster' },
    { label: 'Educative — Ticketmaster system design', url: 'https://www.educative.io/blog/ticketmaster-system-design' },
  ]),
  statement:
    'Design an event ticketing service: fans browse events and seat maps, pick specific seats, hold them for a few minutes while paying, and receive tickets. Popular on-sales bring millions of fans in the same minute for a few tens of thousands of seats.',
  functional: ['Browse and search events; view seat maps with availability.', 'Hold selected seats for a limited time.', 'Pay and confirm a booking; issue tickets.', 'Release holds that expire.'],
  nonFunctional: ['A seat is never sold twice.', 'Fair access during on-sales.', 'Browsing stays fast during spikes.', 'Availability may be a few seconds stale while browsing, never at confirmation.'],
  clarifying: [
    { question: 'Hold duration?', assumption: '10 minutes.' },
    { question: 'Seat selection or best-available?', assumption: 'Both.' },
    { question: 'Resale?', assumption: 'Out of scope.' },
  ],
  capacity: {
    input: { users: 4_320_000, requestsPerUserPerDay: 100, peakFactor: 4, bytesPerRequest: 2000 },
    expected: { averageRps: 5000, peakRps: 20000 },
    assumptions: ['4.32 M daily users, 100 requests each.', 'Normal peak 4×; on-sales go 10× beyond that and need a waiting room.', '~2 KB per response.'],
    derived: ['432 M requests/day × 2 KB ≈ 864 GB/day of responses served: transfer, not storage.', 'Bookings ≈ 10% of requests; payments ≈ a quarter of those.', 'A 50 000-seat on-sale with 2 M fans: 40 fans per seat — most must be told no quickly.'],
  },
  api: [
    { method: 'GET', path: '/v1/events/{id}/seats', purpose: 'Seat map with availability.' },
    { method: 'POST', path: '/v1/holds { eventId, seatIds[] } → { holdId, expiresAt }', purpose: 'Hold seats.' },
    { method: 'POST', path: '/v1/bookings { holdId, paymentToken, idempotencyKey }', purpose: 'Confirm.' },
  ],
  dataModel: [
    { entity: 'seat', fields: ['event_id', 'seat_id', 'status (available/held/sold)', 'hold_id', 'version'], store: 'Relational database partitioned by event', why: 'Conditional updates guarantee single sale.' },
    { entity: 'hold', fields: ['hold_id', 'user', 'seat_ids', 'expires_at'], store: 'In-memory store with TTL', why: 'Fast holds that expire on their own.' },
    { entity: 'booking', fields: ['id', 'user', 'event', 'seats', 'payment_ref', 'status'], store: 'Relational database', why: 'Money and tickets need transactions.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Browses, selects seats, pays.' },
    { id: 'gw', responsibility: 'Auth, bot protection, waiting-room admission tokens.' },
    { id: 'browse', responsibility: 'Serves event pages and seat maps.' },
    { id: 'cache', responsibility: 'Caches event pages and slightly stale availability.' },
    { id: 'eventdb', responsibility: 'Stores events and venues.' },
    { id: 'booking', responsibility: 'Places holds, confirms bookings, releases expired holds.' },
    { id: 'locks', responsibility: 'Atomic seat holds with TTL.' },
    { id: 'bookingdb', responsibility: 'Seat status and bookings with conditional writes.' },
    { id: 'payments', responsibility: 'Charges cards via an external provider.' },
  ],
  deepDives: [
    { topic: 'No double sale', design: 'Hold = atomic set-if-absent per seat with TTL; confirm = conditional update “status=held AND hold_id=X” → sold.', tradeoff: 'Two steps to keep consistent; the database is the final arbiter.' },
    { topic: 'Waiting room', design: 'On-sale traffic enters a virtual queue; admission tokens are issued at the rate checkout can handle.', tradeoff: 'Fans wait, but the system stays up and access is fair.' },
    { topic: 'Seat map freshness', design: 'Serve cached availability; refresh via short polling or pushes during on-sales.', tradeoff: 'Fans may pick a seat that was just taken and must retry.' },
  ],
  flows: [
    { name: 'Hold', steps: ['Fan selects seats.', 'Booking service sets holds atomically for all seats.', 'Any seat already held → release the others and report.', 'Return hold with expiry.'] },
    { name: 'Confirm', steps: ['Fan pays with an idempotency key.', 'Payment succeeds.', 'Conditional update marks seats sold; booking created.', 'Tickets issued; hold cleared.'] },
  ],
  scaling: ['Waiting room in front of hot events.', 'Cache browse traffic aggressively.', 'Partition seats by event; very large events by section.', 'Bot detection at the edge.'],
  reliability: [
    { failure: 'Payment succeeded, confirm failed', handling: 'Idempotent retry of confirm; reconciliation job refunds if seats were lost.' },
    { failure: 'Hold store lost', handling: 'Database seat status remains authoritative; holds re-created or released.' },
    { failure: 'User abandons', handling: 'Hold TTL expires; seats return to the pool.' },
  ],
  security: ['Bot mitigation: challenges, device signals, per-account limits.', 'Per-user ticket limits per event.', 'Tokenised payments only.'],
  tradeoffs: [
    { decision: 'Fairness vs speed', chose: 'Waiting room', gaveUp: 'Instant access for everyone.' },
    { decision: 'Availability display', chose: 'Slightly stale', gaveUp: 'Exact real-time maps.' },
  ],
  alternatives: [
    { name: 'Database row locks for holds', tradeoff: 'One system; lock contention and long-held locks during payment.' },
    { name: 'Lottery for hot events', tradeoff: 'Fair and calm; fans cannot buy instantly.' },
  ],
  evolution: [
    { change: 'Dynamic pricing', response: 'Price per seat class updated by demand, fixed at hold time.' },
    { change: 'Resale', response: 'Transfer ownership with ticket re-issue and anti-scalping limits.' },
  ],
  rubric: [
    { dimension: 'Correctness', weak: 'Read-then-write.', solid: 'Locks.', strong: 'Atomic holds with TTL plus conditional confirm.' },
    { dimension: 'Spikes', weak: 'Autoscale only.', solid: 'Caching.', strong: 'Waiting room sized to checkout capacity.' },
    { dimension: 'Payments', weak: 'Ignored.', solid: 'External provider.', strong: 'Idempotency and reconciliation.' },
    { dimension: 'Abuse', weak: 'Ignored.', solid: 'Rate limits.', strong: 'Bots, purchase limits, fairness.' },
  ],
  experiments: [
    { name: 'On-sale without a waiting room', what: 'Arrival 200 000/s.', design: vary(architecture, { arrivalRate: 200000 }), expect: { bottleneck: 'payments', saturated: true }, lesson: 'Everything saturates; payments, the slowest dependency, fail first. Admit only as many fans as checkout can complete.' },
    { name: 'Holds via database row locks', what: 'Hold time per request rises to 5 ms with contention.', design: vary(architecture, { components: { locks: { serviceMs: 5 } } }), expect: { bottleneck: 'locks', saturated: true }, lesson: 'Contended locks are slow; an in-memory hold store with TTL keeps holds cheap.' },
  ],
  exercises: [
    { task: '2 M fans, 50 000 seats, checkout handles 500 bookings/s. How long until sold out at best?', hint: 'Seats ÷ rate (assume 1 seat each).', check: '100 s — the waiting room must hold everyone else and tell them early.' },
    { task: 'Why does confirm check hold_id and not just status = held?', hint: 'Whose hold is it?', check: 'Otherwise an expired hold re-taken by someone else could be sold to the first user.' },
  ],
};
