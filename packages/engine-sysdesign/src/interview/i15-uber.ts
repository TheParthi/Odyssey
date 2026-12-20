import { c, interviewCredit, l, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 150000,
  components: [
    c('client', 'client', 'Rider and driver apps', 1, 0),
    c('gw', 'gateway', 'API gateway', 30, 0.1),
    c('location', 'service', 'Location service', 60, 0.3),
    c('match', 'service', 'Matching service', 50, 5),
    c('geo', 'cache', 'Geospatial index of drivers (in memory)', 30, 0.15),
    c('trips', 'database', 'Trip database', 10, 4),
  ],
  links: [l('client', 'gw'), l('gw', 'location', 0.95), l('gw', 'match', 0.05), l('location', 'geo'), l('match', 'geo'), l('match', 'trips', 0.2)],
};

export const i15: InterviewPrompt = {
  id: 'sdi-15',
  source: { label: 'I15', title: 'Design Uber' },
  credit: interviewCredit('I15', 'Design Uber', [
    { label: 'Hello Interview — Uber', url: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/uber' },
    { label: 'Karan Pratap Singh — System design: Uber', url: 'https://www.mintlify.com/karanpratapsingh/system-design/interviews/uber' },
  ]),
  statement:
    'Design a ride-hailing service: riders request a ride, see a fare estimate, and are matched to a nearby available driver within seconds; both see each other’s live location until the trip ends and payment is taken.',
  functional: ['Drivers stream their location and availability.', 'Riders get an estimate and request a ride.', 'Match a request to a nearby driver who accepts.', 'Track the trip live; charge at the end.'],
  nonFunctional: ['Match within ~10 s.', 'A driver is never assigned to two trips.', 'Location updates handled at very high rate.', 'Available across city-level failures.'],
  clarifying: [
    { question: 'Location update frequency?', assumption: 'Every 4 s from active drivers.' },
    { question: 'Pooling?', assumption: 'No; single rider per trip.' },
    { question: 'Surge pricing?', assumption: 'Mention as an extension.' },
  ],
  capacity: {
    input: { users: 8_640_000, requestsPerUserPerDay: 1000, peakFactor: 1.5, bytesPerRequest: 50 },
    expected: { averageRps: 100000, peakRps: 150000 },
    assumptions: ['8.64 M daily app users (drivers dominate request volume via location pings).', '1 000 requests per user per day on average.', 'Peak 1.5×.'],
    derived: ['~95% of requests are location updates — they must never touch a disk-based database synchronously.', 'Ride requests ≈ 7 500/s at peak.'],
  },
  api: [
    { method: 'POST', path: '/v1/drivers/location { lat, lng, ts }', purpose: 'Driver ping (or over a persistent socket).' },
    { method: 'POST', path: '/v1/rides { pickup, dropoff } → { rideId, estimate }', purpose: 'Request a ride.' },
    { method: 'POST', path: '/v1/rides/{id}/accept', purpose: 'Driver accepts.' },
  ],
  dataModel: [
    { entity: 'driver_location', fields: ['driver_id', 'cell', 'lat', 'lng', 'status', 'ts'], store: 'In-memory geospatial index with TTL', why: 'Overwritten constantly; only the latest matters.' },
    { entity: 'trip', fields: ['id', 'rider', 'driver', 'status', 'route', 'fare', 'request_id (unique)'], store: 'Relational database with a unique index on driver where status is active, and on request_id', why: 'Money and state transitions need transactions; the unique indexes make “one active trip per driver” and “one trip per request” rules the database enforces.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Driver app streams location; rider app requests and tracks.' },
    { id: 'gw', responsibility: 'Auth and routing; persistent connections for live updates.' },
    { id: 'location', responsibility: 'Validates pings and updates the geo index.' },
    { id: 'match', responsibility: 'Finds nearby available drivers, offers the trip, and on accept inserts the active trip in the trip database, which refuses a driver who already has one.' },
    { id: 'geo', responsibility: 'Answers “drivers within r of point” using geohash/H3 cells.' },
    { id: 'trips', responsibility: 'Stores trips and their state machine.' },
  ],
  deepDives: [
    { topic: 'Geospatial index', design: 'Bucket drivers by geohash or hexagonal cells; search the rider’s cell and neighbours.', tradeoff: 'Cell size trades search breadth against hot cells downtown.' },
    { topic: 'No double booking', design: 'Offer to one driver at a time with a short timeout. Acceptance inserts the trip in one transaction; a unique index on driver for active trips rejects a second active trip, so the lock lives in the durable trip database. The status in the in-memory geo index is only a hint for search and is corrected from the trip database.', tradeoff: 'Sequential offers are slower; parallel offers need conflict resolution.' },
    { topic: 'Location fan-out', design: 'Only stream a driver’s location to the rider on their trip; batch pings server-side.', tradeoff: 'Lower freshness for distant observers.' },
  ],
  flows: [
    { name: 'Request', steps: ['Rider requests; fare estimated.', 'Matching queries nearby available drivers.', 'Offers the closest; on timeout, the next.', 'On accept, the trip is inserted; the unique active-trip index refuses a driver already on a trip.'] },
    { name: 'Trip', steps: ['Both apps share live location via the trip channel.', 'Driver ends trip; fare computed from route.', 'Payment charged asynchronously.'] },
  ],
  scaling: ['Partition the geo index by city/region.', 'Location service stateless; batched index writes.', 'Matching per region; trip DB sharded by city.', 'Persistent connections on dedicated gateways.'],
  reliability: [
    { failure: 'Geo index node lost', handling: 'Rebuilt within seconds from the next pings (data is ephemeral); driver locks are not lost because they are the active trips in the trip database.' },
    { failure: 'Driver accepts twice / two riders', handling: 'The unique active-trip index rejects the second insert; a retried request with the same request_id returns the existing trip.' },
    { failure: 'Payment provider down', handling: 'Trip completes; charge retried from a queue.' },
  ],
  security: ['Verify drivers; detect GPS spoofing with speed/route checks.', 'Location visible only to trip participants.', 'Mask phone numbers between rider and driver.'],
  tradeoffs: [
    { decision: 'Location storage', chose: 'In-memory, latest only', gaveUp: 'Durable history in the hot path.' },
    { decision: 'Offers', chose: 'One driver at a time', gaveUp: 'Fastest possible acceptance.' },
  ],
  alternatives: [
    { name: 'Quadtree index', tradeoff: 'Adapts to density; rebalancing under constant updates is costly.' },
    { name: 'Database with geo indexes', tradeoff: 'Simple; cannot take 100 k+ writes/s of ephemeral data cheaply.' },
  ],
  evolution: [
    { change: 'Surge pricing', response: 'Stream supply/demand per cell into a pricing service.' },
    { change: 'Pooling', response: 'Matching considers routes of in-progress trips.' },
  ],
  rubric: [
    { dimension: 'Location ingest', weak: 'Write each ping to SQL.', solid: 'In-memory store.', strong: 'Geo cells, TTL, batching and partitioning by region.' },
    { dimension: 'Matching', weak: 'Scan all drivers.', solid: 'Nearby search.', strong: 'Offer protocol and double-booking prevention.' },
    { dimension: 'State', weak: 'Unclear.', solid: 'Trip table.', strong: 'Explicit state machine with idempotent transitions.' },
    { dimension: 'Failure', weak: 'Ignored.', solid: 'Replicas.', strong: 'Ephemeral rebuild, async payments.' },
  ],
  experiments: [
    { name: 'Concert ends: ride requests ×4', what: 'Request share rises to 20%; location pings fall to the other 80%.', design: vary(architecture, { links: [l('client', 'gw'), l('gw', 'location', 0.8), l('gw', 'match', 0.2), l('location', 'geo'), l('match', 'geo'), l('match', 'trips', 0.2)] }), expect: { bottleneck: 'match', saturated: true }, lesson: 'Matching is the expensive step; scale it per region ahead of known events.' },
    { name: 'Geo index not partitioned', what: 'Only 5 index nodes.', design: vary(architecture, { components: { geo: { replicas: 5 } } }), expect: { bottleneck: 'geo', saturated: true }, lesson: 'Location writes are the volume; the index must be partitioned by region.' },
  ],
  exercises: [
    { task: '500 000 active drivers ping every 4 s. Writes per second?', hint: 'Drivers ÷ interval.', check: '125 000 writes/s.' },
    { task: 'Why search neighbouring cells as well as the rider’s own?', hint: 'Edges.', check: 'A driver just across a cell border may be the closest.' },
  ],
};
