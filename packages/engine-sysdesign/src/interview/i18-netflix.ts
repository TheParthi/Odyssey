import { c, interviewCredit, l, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 150000,
  components: [
    c('client', 'client', 'TVs, phones, browsers', 1, 0),
    c('gw', 'gateway', 'API gateway', 30, 0.1),
    c('api', 'service', 'Device API layer', 100, 0.5),
    c('recocache', 'cache', 'Personalised home-row cache', 30, 0.25, 0.95),
    c('reco', 'service', 'Recommendation service', 30, 5),
    c('catalog', 'service', 'Catalog / metadata service', 20, 0.3),
    c('playback', 'service', 'Playback service (licence + CDN steering)', 20, 1),
    c('cdn', 'cdn', 'Video CDN inside ISPs (first segments of each play start)', 200, 2),
  ],
  links: [l('client', 'gw'), l('gw', 'api'), l('api', 'recocache', 0.6), l('api', 'catalog', 0.3), l('api', 'playback', 0.1), l('recocache', 'reco', 0.05), l('playback', 'cdn')],
};

export const i18: InterviewPrompt = {
  id: 'sdi-18',
  source: { label: 'I18', title: 'Design Netflix' },
  credit: interviewCredit('I18', 'Design Netflix', [
    { label: 'Karan Pratap Singh — System design: Netflix (dev.to)', url: 'https://dev.to/karanpratapsingh/system-design-netflix-3d9g' },
    { label: 'Karan Pratap Singh — System design: Netflix (mintlify)', url: 'https://www.mintlify.com/karanpratapsingh/system-design/interviews/netflix' },
  ]),
  statement:
    'Design a subscription video streaming service: members browse a personalised home screen, press play, and watch films and series at the best quality their device and network allow, resuming where they left off on any device.',
  functional: ['Personalised home screen of rows.', 'Play titles with adaptive quality.', 'Resume position across devices.', 'Profiles and parental controls.'],
  nonFunctional: ['Playback starts in under 2 s.', 'Very high availability during evening peaks.', 'Video bytes served from caches inside or near ISPs.', 'Graceful degradation: a missing row is acceptable, failed playback is not.'],
  clarifying: [
    { question: 'Catalogue size?', assumption: 'Tens of thousands of titles; new ones weekly.' },
    { question: 'Upload by users?', assumption: 'No; studio content ingested and encoded offline.' },
    { question: 'Live events?', assumption: 'Out of scope.' },
  ],
  capacity: {
    input: { users: 216_000_000, requestsPerUserPerDay: 20, peakFactor: 3, bytesPerRequest: 5000 },
    expected: { averageRps: 50000, peakRps: 150000 },
    assumptions: ['216 M daily members, 20 API calls each (video bytes go to the CDN).', 'Evening peak 3×.', '~5 KB per API response.'],
    derived: ['4.32 B requests/day × 5 KB ≈ 21.6 TB/day of API responses served: transfer, not storage.', 'Play starts ≈ 10% of calls → 15 000/s at peak.', 'At ~5 Mb/s per stream, millions of concurrent streams need terabits per second — only an ISP-embedded CDN can carry that.'],
  },
  api: [
    { method: 'GET', path: '/v1/home?profile', purpose: 'Personalised rows.' },
    { method: 'POST', path: '/v1/play { titleId, device } → { manifest, licence, cdnUrls }', purpose: 'Start playback.' },
    { method: 'PUT', path: '/v1/progress { titleId, position }', purpose: 'Resume position.' },
  ],
  dataModel: [
    { entity: 'title', fields: ['id', 'metadata', 'artwork', 'encodes[]'], store: 'Catalog store, replicated and cached', why: 'Read everywhere, changes rarely.' },
    { entity: 'viewing_history', fields: ['profile_id', 'title_id', 'position', 'updated_at'], store: 'Wide-column store partitioned by profile', why: 'High write rate, per-profile reads.' },
    { entity: 'home_rows', fields: ['profile_id → ordered rows of title ids'], store: 'Cache, precomputed offline', why: 'Expensive to compute, cheap to serve.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Renders UI, chooses bitrate, reports progress.' },
    { id: 'gw', responsibility: 'Auth and routing.' },
    { id: 'api', responsibility: 'Device-specific aggregation of rows, metadata and playback.' },
    { id: 'recocache', responsibility: 'Serves precomputed personalised rows.' },
    { id: 'reco', responsibility: 'Computes rows on a cache miss (offline models + online re-ranking).' },
    { id: 'catalog', responsibility: 'Title metadata and artwork.' },
    { id: 'playback', responsibility: 'Checks entitlement, issues DRM licence, picks the best CDN servers.' },
    { id: 'cdn', responsibility: 'Serves the video bytes from servers inside or near ISPs; the model counts the first segments of each play start.' },
  ],
  deepDives: [
    { topic: 'Content delivery', design: 'Pre-position popular titles overnight on caches inside ISPs; steer each play to a healthy nearby cache.', tradeoff: 'Storage at many edges; prediction of what will be popular.' },
    { topic: 'Encoding', design: 'Per-title (or per-shot) encoding ladders so simple content uses lower bitrates for the same quality.', tradeoff: 'More compute up front; much less bandwidth.' },
    { topic: 'Resilience', design: 'Fallbacks per dependency: unpersonalised rows if recommendations fail; circuit breakers; chaos testing.', tradeoff: 'Degraded experience instead of an error page.' },
  ],
  flows: [
    { name: 'Open app', steps: ['API fetches precomputed rows from cache.', 'Fills in metadata and artwork from catalog.', 'Returns a device-shaped page.'] },
    { name: 'Press play', steps: ['Playback checks entitlement and issues a licence.', 'Steering returns a ranked list of nearby caches.', 'Client streams segments, adapting bitrate; reports progress.'] },
  ],
  scaling: ['ISP-embedded caches carry video bytes.', 'Stateless API tier scaled per region with active-active regions.', 'Recommendations precomputed offline; online only re-ranks.', 'Viewing history partitioned by profile.'],
  reliability: [
    { failure: 'Recommendation service down', handling: 'Serve popular/unpersonalised rows.' },
    { failure: 'Region failure', handling: 'Evacuate traffic to other regions (active-active).' },
    { failure: 'Edge cache fails mid-stream', handling: 'Client switches to the next cache in its list.' },
  ],
  security: ['DRM licences bound to device and session.', 'Account sharing and credential-stuffing defences at login.', 'Profiles isolate history and parental limits.'],
  tradeoffs: [
    { decision: 'Recommendations', chose: 'Precomputed rows', gaveUp: 'Fully real-time personalisation.' },
    { decision: 'Delivery', chose: 'Own ISP-embedded CDN', gaveUp: 'Simplicity of a commercial CDN only.' },
  ],
  alternatives: [
    { name: 'Commercial CDN only', tradeoff: 'No hardware to run; higher cost and less control at this volume.' },
    { name: 'Compute home rows per request', tradeoff: 'Freshest; too expensive at evening peak.' },
  ],
  evolution: [
    { change: 'Live events', response: 'Low-latency live encoding and a different caching strategy.' },
    { change: 'Ad-supported tier', response: 'Ad decisioning service and server-side ad insertion.' },
  ],
  rubric: [
    { dimension: 'Delivery', weak: 'Stream from app servers.', solid: 'CDN.', strong: 'ISP-embedded caches, pre-positioning and steering.' },
    { dimension: 'Personalisation', weak: 'Same page for all.', solid: 'Recommendation service.', strong: 'Offline precompute + online re-rank with fallbacks.' },
    { dimension: 'Resilience', weak: 'Unstated.', solid: 'Replicas.', strong: 'Fallbacks per dependency, multi-region active-active.' },
    { dimension: 'Encoding', weak: 'One bitrate.', solid: 'Bitrate ladder.', strong: 'Per-title ladders and their bandwidth effect.' },
  ],
  experiments: [
    { name: 'Premiere night: play starts ×3', what: 'Playback share rises to 30%.', design: vary(architecture, { links: [l('client', 'gw'), l('gw', 'api'), l('api', 'recocache', 0.6), l('api', 'catalog', 0.3), l('api', 'playback', 0.3), l('recocache', 'reco', 0.05), l('playback', 'cdn')] }), expect: { bottleneck: 'playback', saturated: true }, lesson: 'Play starts cluster at release times; playback must be sized for the premiere, not the average.' },
    { name: 'Row cache flushed', what: 'Half the home screens are computed live.', design: vary(architecture, { components: { recocache: { hitRate: 0.5 } }, links: [l('client', 'gw'), l('gw', 'api'), l('api', 'recocache', 0.6), l('api', 'catalog', 0.3), l('api', 'playback', 0.1), l('recocache', 'reco', 0.5), l('playback', 'cdn')] }), expect: { bottleneck: 'reco', saturated: true }, lesson: 'Precomputation is what makes personalisation affordable; fall back to generic rows when the cache is cold.' },
  ],
  exercises: [
    { task: '10 M concurrent streams at 5 Mb/s. Total egress?', hint: 'Multiply and convert.', check: '50 Tb/s.' },
    { task: 'Which failure should degrade and which must not?', hint: 'Home rows vs playback.', check: 'Rows can fall back to generic lists; playback must succeed or retry another cache.' },
  ],
};
