import { c, interviewCredit, l, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 100000,
  components: [
    c('client', 'client', 'Map apps', 1, 0),
    c('gw', 'gateway', 'API gateway', 20, 0.1),
    c('tiles', 'cache', 'Tile CDN / edge cache', 40, 0.2, 0.98),
    c('tilestore', 'database', 'Tile origin storage', 10, 5),
    c('route', 'service', 'Routing service (precomputed graph)', 300, 15),
    c('traffic', 'service', 'Live traffic service', 12, 0.5),
    c('geocode', 'service', 'Geocoding / place search', 10, 1.5),
  ],
  links: [l('client', 'gw'), l('gw', 'tiles', 0.8), l('gw', 'route', 0.15), l('gw', 'geocode', 0.05), l('tiles', 'tilestore', 0.02), l('route', 'traffic')],
};

export const i16: InterviewPrompt = {
  id: 'sdi-16',
  source: { label: 'I16', title: 'Design Google Maps' },
  credit: interviewCredit('I16', 'Design Google Maps', [
    { label: 'techinterview.org — Google Maps navigation', url: 'https://www.techinterview.org/post/3233463537/system-design-google-maps-navigation/' },
    { label: 'nishchalnishant notes — Google Maps', url: 'https://nishchalnishant.gitbook.io/system-design/system-design-hld+lld/hld/notes/interview-process/3-google-map' },
  ]),
  statement:
    'Design a maps and navigation service: users pan and zoom a world map, search for places, and get driving directions with an ETA that reflects live traffic, rerouting as conditions change.',
  functional: ['Render the map at any zoom level.', 'Search places and addresses.', 'Compute routes and ETAs with live traffic.', 'Turn-by-turn navigation with rerouting.'],
  nonFunctional: ['Map tiles load in under 200 ms.', 'Routes in under 1 s for city trips.', 'ETA accurate within a few minutes.', 'Works offline for downloaded areas.'],
  clarifying: [
    { question: 'Vector or raster tiles?', assumption: 'Vector tiles, styled on the device.' },
    { question: 'Modes?', assumption: 'Driving first; walking/transit as extensions.' },
    { question: 'Traffic source?', assumption: 'Anonymised speed reports from navigating phones.' },
  ],
  capacity: {
    input: { users: 86_400_000, requestsPerUserPerDay: 50, peakFactor: 2, bytesPerRequest: 20000 },
    expected: { averageRps: 50000, peakRps: 100000 },
    assumptions: ['86.4 M daily users, 50 requests each (mostly tiles).', 'Peak 2× (commutes).', '~20 KB per tile on average.'],
    derived: ['~69 TB/day of tile traffic (80% of 4.32 B requests × 20 KB; all requests together ≈ 86 TB/day served) — a CDN job, and transfer, not storage.', 'Routing is ~15% of requests but by far the most CPU per request.'],
  },
  api: [
    { method: 'GET', path: 'CDN: /tiles/{z}/{x}/{y}.pbf', purpose: 'Vector tile.' },
    { method: 'GET', path: '/v1/route?from&to&mode', purpose: 'Route, ETA and alternatives.' },
    { method: 'GET', path: '/v1/places?q&near', purpose: 'Search.' },
  ],
  dataModel: [
    { entity: 'road graph', fields: ['nodes (intersections)', 'edges (segments, length, speed limit)', 'precomputed shortcuts'], store: 'In-memory graph per region', why: 'Routing needs fast graph traversal.' },
    { entity: 'tile', fields: ['z/x/y → vector data', 'version'], store: 'Object storage behind CDN', why: 'Immutable per version, highly cacheable.' },
    { entity: 'segment_speed', fields: ['segment_id', 'speed', 'window'], store: 'In-memory store fed by streams', why: 'Updated every minute.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Renders vector tiles, caches them, follows navigation.' },
    { id: 'gw', responsibility: 'Routing of API calls; tiles mostly bypass it via the CDN.' },
    { id: 'tiles', responsibility: 'Edge cache of tiles.' },
    { id: 'tilestore', responsibility: 'Origin storage of pre-generated tiles per version.' },
    { id: 'route', responsibility: 'Shortest-path queries over the road graph with traffic weights.' },
    { id: 'traffic', responsibility: 'Current segment speeds from aggregated location reports.' },
    { id: 'geocode', responsibility: 'Turns text into places and coordinates.' },
  ],
  deepDives: [
    { topic: 'Routing speed', design: 'Precompute shortcuts (contraction hierarchies) so queries explore thousands, not millions, of nodes; apply live traffic as weight overrides.', tradeoff: 'Preprocessing cost and complexity when weights change often.' },
    { topic: 'Tiles', design: 'Pre-generate vector tiles per zoom level; version them; clients style locally.', tradeoff: 'Regeneration on map updates; huge but static data.' },
    { topic: 'Traffic', design: 'Stream anonymised speeds from navigating phones, map-match to segments, aggregate per minute.', tradeoff: 'Sparse data on quiet roads; privacy safeguards needed.' },
  ],
  flows: [
    { name: 'Get directions', steps: ['Geocode destination.', 'Route service runs a shortcut-based search.', 'Weights adjusted with current traffic.', 'Return route and ETA; client navigates.'] },
    { name: 'Reroute', steps: ['Client reports position off-route or traffic changes.', 'Route recomputed from current position.', 'Client switches if the new ETA is better by a margin.'] },
  ],
  scaling: ['CDN for tiles; clients cache aggressively.', 'Road graph partitioned by region, replicated widely.', 'Traffic aggregation as a stream job.', 'Precompute popular routes/ETAs.'],
  reliability: [
    { failure: 'Traffic service stale', handling: 'Fall back to historical speeds per time of day.' },
    { failure: 'Route servers overloaded', handling: 'Shed alternative-route computation first.' },
    { failure: 'Bad tile release', handling: 'Versioned tiles allow instant rollback.' },
  ],
  security: ['Anonymise and aggregate location reports; drop trip starts/ends near homes.', 'API keys and quotas for third-party use.'],
  tradeoffs: [
    { decision: 'Routing algorithm', chose: 'Precomputed shortcuts + overrides', gaveUp: 'Simplicity of plain Dijkstra.' },
    { decision: 'Tiles', chose: 'Vector, styled on device', gaveUp: 'Zero client rendering cost of raster.' },
  ],
  alternatives: [
    { name: 'A* on the raw graph', tradeoff: 'Simple, live weights trivially; too slow for long routes at scale.' },
    { name: 'Raster tiles', tradeoff: 'Simple clients; larger downloads and no restyling.' },
  ],
  evolution: [
    { change: 'Transit directions', response: 'Time-dependent graph from timetables.' },
    { change: 'Offline maps', response: 'Download tile packs and a regional routing graph.' },
  ],
  rubric: [
    { dimension: 'Map delivery', weak: 'Render server-side per request.', solid: 'Tiles + CDN.', strong: 'Vector tiles, versioning, client caching.' },
    { dimension: 'Routing', weak: 'Dijkstra on everything.', solid: 'A*.', strong: 'Precomputation and live-weight handling.' },
    { dimension: 'Traffic', weak: 'Ignored.', solid: 'Live speeds.', strong: 'Pipeline, map-matching, fallbacks, privacy.' },
    { dimension: 'Capacity', weak: 'None.', solid: 'QPS.', strong: 'Separates byte-heavy tiles from CPU-heavy routing.' },
  ],
  experiments: [
    { name: 'Morning rush: routing doubles', what: 'Route share rises to 30%.', design: vary(architecture, { links: [l('client', 'gw'), l('gw', 'tiles', 0.65), l('gw', 'route', 0.3), l('gw', 'geocode', 0.05), l('tiles', 'tilestore', 0.02), l('route', 'traffic')] }), expect: { bottleneck: 'route', saturated: true }, lesson: 'Routing CPU is the scarce resource; scale it on a schedule before commutes.' },
    { name: 'New map style invalidates tiles', what: 'Edge miss rate jumps to 20%.', design: vary(architecture, { components: { tiles: { hitRate: 0.8 } }, links: [l('client', 'gw'), l('gw', 'tiles', 0.8), l('gw', 'route', 0.15), l('gw', 'geocode', 0.05), l('tiles', 'tilestore', 0.2), l('route', 'traffic')] }), expect: { bottleneck: 'tilestore', saturated: true }, lesson: 'Roll out new tile versions gradually or pre-warm edges.' },
  ],
  exercises: [
    { task: 'How many tiles cover the world at zoom 12?', hint: '4^z.', check: '4^12 ≈ 16.8 M tiles.' },
    { task: 'Why separate tiles from routing in capacity planning?', hint: 'Bytes vs CPU.', check: 'Tiles are cacheable bytes; routing is per-request computation that cannot be cached the same way.' },
  ],
};
