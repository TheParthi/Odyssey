import type { Curriculum, Exercise, Lesson, Tagged, Unit } from '@odyssey/contracts';
import type { Design } from '@odyssey/engine-sysdesign';
import { curated } from '@odyssey/provenance';

/**
 * The System Design curriculum (M07).
 *
 * `phase0.5/02-module-architecture.md` calls this module the product's highest fabrication
 * risk, *"precisely because the real thing is unobservable"*. Every figure the studio shows is
 * therefore `modelled`, the model's assumptions are listed beside it, and the lessons spend as
 * much effort on what the model cannot tell you as on what it can.
 */

const AUTHOR = curated(null, 'docs/content/sysdesign', null) as Extract<
  Tagged<null>,
  { provenance: 'curated' }
>;

const MEASURED = 'computed by the stated model and pinned by sysdesign-answer-keys.test.ts';

export type SysExercise = Exercise;
type SysLesson = Lesson<SysExercise>;

/** The design each lesson opens with. The learner edits it and watches the numbers move. */
export const LESSON_DESIGN: Readonly<Record<string, Design>> = {
  'sys-01-capacity': {
    entry: 'gw',
    arrivalRate: 100,
    components: [
      { id: 'gw', kind: 'gateway', label: 'Gateway', replicas: 1, serviceMs: 1 },
      { id: 'svc', kind: 'service', label: 'Service', replicas: 2, serviceMs: 10 },
      { id: 'db', kind: 'database', label: 'Database', replicas: 1, serviceMs: 5 },
    ],
    links: [
      { from: 'gw', to: 'svc' },
      { from: 'svc', to: 'db' },
    ],
  },
  'sys-02-queueing': {
    entry: 'gw',
    arrivalRate: 180,
    components: [
      { id: 'gw', kind: 'gateway', label: 'Gateway', replicas: 1, serviceMs: 1 },
      { id: 'svc', kind: 'service', label: 'Service', replicas: 2, serviceMs: 10 },
    ],
    links: [{ from: 'gw', to: 'svc' }],
  },
  'sys-03-caching': {
    entry: 'gw',
    arrivalRate: 100,
    components: [
      { id: 'gw', kind: 'gateway', label: 'Gateway', replicas: 1, serviceMs: 1 },
      { id: 'svc', kind: 'service', label: 'Service', replicas: 20, serviceMs: 10 },
      { id: 'db', kind: 'database', label: 'Database', replicas: 1, serviceMs: 50 },
    ],
    links: [
      { from: 'gw', to: 'svc' },
      { from: 'svc', to: 'db' },
    ],
  },
  'sys-04-tradeoffs': {
    entry: 'gw',
    arrivalRate: 400,
    components: [
      { id: 'gw', kind: 'gateway', label: 'Gateway', replicas: 2, serviceMs: 1 },
      { id: 'svc', kind: 'service', label: 'Service', replicas: 8, serviceMs: 10 },
      { id: 'cache', kind: 'cache', label: 'Cache', replicas: 1, serviceMs: 1, hitRate: 0.8 },
      { id: 'db', kind: 'database', label: 'Database', replicas: 4, serviceMs: 20 },
      { id: 'queue', kind: 'queue', label: 'Write queue', replicas: 1, serviceMs: 2 },
    ],
    links: [
      { from: 'gw', to: 'svc' },
      { from: 'svc', to: 'cache' },
      { from: 'cache', to: 'db', share: 0.2 },
      { from: 'svc', to: 'queue', share: 0.1 },
    ],
  },
};

/* ------------------------------------------------------------------ lessons */

const capacity: SysLesson = {
  id: 'sys-01-capacity',
  title: 'Capacity, before anything else',
  objective:
    'Work out how much traffic a design can carry, and find the component that decides the answer.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'Before architecture there is arithmetic. How many requests a second, how much data, how big is the peak. Most design discussions that go nowhere are missing these three numbers.',
    },
    {
      kind: 'prose',
      body:
        'Capacity for one component is simple: if a request costs it 10ms of work, one instance can serve **100 requests a second**, and two instances can serve 200. Adding instances multiplies capacity; it does not make any single request faster.',
    },
    {
      kind: 'example',
      body:
        'The opening design takes 100 requests a second through a gateway, a service with two replicas at 10ms, and a database with one replica at 5ms. The Analysis pane reports the service at **50% utilisation** and the database at **50%**, and the whole design breaking at **200 requests a second**.',
    },
    {
      kind: 'prose',
      body:
        'The **bottleneck** is whichever component reaches 100% first, and it is not always the slowest one — a slow component with many replicas can be far less busy than a fast one with a single replica. Everything else is irrelevant until the bottleneck is fixed, because the system can only go as fast as its busiest part.',
    },
    {
      kind: 'caution',
      body:
        'Every number in this studio is **modelled**, not measured. Nothing here observed a real system, and nothing could: the model assumes steady traffic, identical requests, perfect load balancing and no failures. The Assumptions panel lists all of them. Treat the figures as the consequences of those assumptions and nothing more — they are a way to think, not a prediction.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'sys-01-x1',
      prompt:
        'A component takes 20ms per request and has 3 replicas. How many requests a second can it serve?',
      unit: 'requests/second',
      expected: curated(150, MEASURED),
      tolerance: 0,
      hints: [
        'One replica serves 1000 ÷ 20 requests a second.',
        'Replicas multiply capacity.',
      ],
      explanation:
        '150. One replica manages 50 a second, and three manage 150. Notice what this does **not** say: a request still takes 20ms of work however many replicas there are.',
    },
    {
      kind: 'choice',
      id: 'sys-01-x2',
      prompt: 'Your bottleneck is the database. What is the effect of doubling the web servers?',
      options: [
        { id: 'a', label: 'Nothing useful — the database still decides the limit' },
        { id: 'b', label: 'Throughput doubles' },
        { id: 'c', label: 'Latency halves' },
        { id: 'd', label: 'It depends on the cache hit rate' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'Only if the web servers were the limit. Traffic they accept still has to go through the database, which has not changed.',
        c: 'Doubling capacity at a component that was not busy changes almost nothing about its latency, and nothing at all about the database behind it.',
        d: 'A cache would change which component is the bottleneck. Adding web servers does not.',
      },
      hints: ['Which component reaches 100% first?'],
      explanation:
        'Scaling anything other than the bottleneck buys nothing and costs money. Try it in the editor: raise the service replicas and watch the breaking point stay where it is.',
    },
    {
      kind: 'explain',
      id: 'sys-01-x3',
      prompt:
        'Estimate the storage for a service with 1 million users posting 20 times a day at 2KB each. Show your working.',
      modelAnswer:
        '1,000,000 × 20 = 20 million writes a day. At 2KB each that is 40GB a day, which is about 14.6TB a year. Spread evenly that is roughly 230 writes a second, and traffic is never even — at a peak factor of 3 it is around 700 a second. The useful part of the answer is the order of magnitude: terabytes a year and hundreds of writes a second is a different design from gigabytes and tens, and the estimate is there to tell those apart rather than to be right to two decimal places.',
      keyPoints: [
        '20 million writes a day',
        'About 40GB a day, 14.6TB a year',
        'About 230 writes a second average',
        'Peak is a multiple of average, never equal to it',
        'The order of magnitude is the answer; precision is not',
      ],
      hints: ['There are 86,400 seconds in a day.'],
      explanation:
        'Compare with the model answer and mark your own. The Estimate panel does this arithmetic for any inputs you give it — the point of doing it by hand once is being able to sanity-check anything that disagrees.',
    },
  ],
};

const queueing: SysLesson = {
  id: 'sys-02-queueing',
  title: 'Why 90% busy is not 10% spare',
  objective:
    'Explain why latency rises sharply well before a component reaches capacity, and plan around it.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'The most expensive misunderstanding in capacity planning is treating utilisation as a fuel gauge. At 90% busy a component is not comfortably coping with 10% to spare — it is close to the point where latency runs away.',
    },
    {
      kind: 'prose',
      body:
        'Requests do not arrive politely spaced out. They clump, and when one arrives while another is being served it waits. The more utilised the component, the more often that happens, and the queue feeds on itself.',
    },
    {
      kind: 'prose',
      body:
        'The model uses the standard M/M/1 estimate: **wait = service × u / (1 − u)**. At 50% utilisation the wait equals the service time, so latency doubles. At 90% it is nine times. At 99% it is ninety-nine times — and at 100% the formula gives infinity, which is the mathematics telling you the queue never stops growing.',
    },
    {
      kind: 'example',
      body:
        'The opening design runs 180 requests a second into a service with 200 of capacity: **90% utilisation**, and the Analysis pane reports **100ms** of latency for 10ms of actual work. Drop the arrival rate to 100 and the same service reports **20ms**. Nearly double the traffic, five times the latency.',
    },
    {
      kind: 'caution',
      body:
        'M/M/1 assumes random arrivals and a single queue, and real systems match that only loosely. The **shape** is what to take from it — latency curving upwards steeply near capacity — rather than the exact figure. The Assumptions panel says so, and this is the lesson where it matters most.',
    },
    {
      kind: 'prose',
      body:
        'The practical consequence: plan for a utilisation target well under 100%. Teams commonly aim at 60–70% at peak, and the reason is this curve rather than caution for its own sake.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'sys-02-x1',
      prompt:
        'A component with a 10ms service time runs at 90% utilisation. What latency does the model report?',
      unit: 'ms',
      expected: curated(100, MEASURED),
      tolerance: 0,
      hints: [
        'wait = service × u / (1 − u).',
        'u = 0.9, so u / (1 − u) = 9.',
        'Latency is the service time plus the wait.',
      ],
      explanation:
        '100ms: 10ms of work plus 90ms of waiting. The work never changed — all of the extra is queue.',
    },
    {
      kind: 'choice',
      id: 'sys-02-x2',
      prompt: 'Why does the model report no latency at all at 100% utilisation?',
      options: [
        { id: 'a', label: 'The queue grows without bound, so there is no finite answer to report' },
        { id: 'b', label: 'Because the component has crashed' },
        { id: 'c', label: 'It is a gap in the model' },
        { id: 'd', label: 'Latency equals the service time at exactly 100%' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'Nothing has crashed. Work is arriving at least as fast as it can be done, so the backlog grows for as long as that lasts.',
        c: 'It is the model being honest. Reporting a large finite number would imply the system settles at it, and it does not.',
        d: 'That is the figure at zero utilisation, where nothing ever waits.',
      },
      hints: ['What happens to a queue when work arrives exactly as fast as it is finished?'],
      explanation:
        'Refusing to print a number is the right behaviour: any finite latency would be a fiction. This is the same principle as the SQL studio refusing a stage its engine cannot corroborate.',
    },
    {
      kind: 'explain',
      id: 'sys-02-x3',
      prompt:
        'Your service is at 70% utilisation and marketing plans a campaign expected to add 40% more traffic. What do you tell them?',
      modelAnswer:
        'That 70% plus 40% more traffic is 98% utilisation, which is not "a bit busier" — it is the part of the curve where latency runs away. At 70% the queue adds about 2.3 times the service time; at 98% it adds about 49 times. So I would say the current capacity cannot absorb the campaign, give the number of replicas needed to bring peak utilisation back to around 70%, and note that the estimate assumes the 40% is spread evenly, when a campaign is exactly the sort of traffic that is not — so I would plan for the peak hour rather than the daily average.',
      keyPoints: [
        '70% × 1.4 is 98%, not "a little more"',
        'The queueing term grows far faster than the traffic',
        'Give the capacity needed, not just the warning',
        'Campaign traffic is bursty; the average understates the peak',
      ],
      hints: ['Work out the new utilisation first, then what the formula does with it.'],
      explanation:
        'Compare with the model answer and mark your own. Set the arrival rate in the editor to check the two utilisation figures before you trust this reasoning.',
    },
  ],
};

const caching: SysLesson = {
  id: 'sys-03-caching',
  title: 'What a cache is actually for',
  objective:
    'Say when a cache helps and when it does nothing, and show which by changing the design.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'A cache does one thing: it stops requests reaching something expensive. It does not make the expensive thing faster, and it helps only if that thing was the bottleneck.',
    },
    {
      kind: 'example',
      body:
        'The opening design has a database at 50ms with one replica — **20 requests a second** — behind a service with 20 replicas. The database is the bottleneck and the whole design breaks at 20 requests a second. Add a cache with an 80% hit rate in front of it and only a fifth of the traffic arrives: the breaking point rises to **100**.',
    },
    {
      kind: 'prose',
      body:
        'Now try the opposite. In lesson 1’s design the service was the bottleneck, and a cache in front of its database changes nothing at all — the breaking point stays exactly where it was. This is the most common wasted optimisation in system design: a cache added where the pressure was not.',
    },
    {
      kind: 'caution',
      body:
        'The model says nothing about the hard part of caching: **staleness**. A cached value can be wrong, and deciding how wrong is acceptable, and for how long, is a product decision no model can make for you. Invalidation is genuinely difficult and is not simulated here at all.',
    },
    {
      kind: 'prose',
      body:
        'Hit rate is the whole game. At 80% a cache removes four requests in five; at 20% it removes one in five and adds a lookup to every request, so it can make a system slower. The model will show you that if you set the hit rate low.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'sys-03-x1',
      prompt:
        'The opening design breaks at 20 requests a second. With an 80% cache hit rate in front of the database, where does it break?',
      unit: 'requests/second',
      expected: curated(100, MEASURED),
      tolerance: 0,
      hints: [
        'Only the misses reach the database.',
        'A 20% miss rate means the database sees a fifth of the traffic.',
        'If it can serve 20 a second and sees a fifth, how much can arrive?',
      ],
      explanation:
        '100. The database still serves only 20 a second — nothing made it faster — but now that is 20% of the arriving traffic, so 100 can arrive. The cache bought a five-times improvement by removing load, not by adding speed.',
    },
    {
      kind: 'choice',
      id: 'sys-03-x2',
      prompt:
        'You add a cache in front of a database that was at 10% utilisation. What happens to the breaking point?',
      options: [
        { id: 'a', label: 'Nothing — something else was the bottleneck' },
        { id: 'b', label: 'It rises, because the database sees less traffic' },
        { id: 'c', label: 'It falls, because the cache adds a step' },
        { id: 'd', label: 'It rises in proportion to the hit rate' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'It does see less traffic, and it had plenty of room already. Relieving a component that was not under pressure changes no limit.',
        c: 'The cache is fast enough here that it does not become the bottleneck itself, so the limit is unchanged rather than worse — though a slow cache genuinely could make things worse.',
        d: 'Only when the cached component is the bottleneck. That is the whole condition.',
      },
      hints: ['Which component reaches 100% first, before and after?'],
      explanation:
        'Try it: lesson 1’s design has a comfortable database, and adding a cache leaves the breaking point at 200. Optimise the bottleneck or do not optimise.',
    },
  ],
};

const tradeoffs: SysLesson = {
  id: 'sys-04-tradeoffs',
  title: 'Trade-offs, and what the model will not tell you',
  objective:
    'Choose between designs on explicit grounds, and name the questions the numbers cannot answer.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'By now the model can tell you where a design breaks and what it costs in latency. What it cannot tell you is which design to build, because the hard parts are not in it.',
    },
    {
      kind: 'prose',
      body:
        'The opening design has a cache, a queue for writes and eight service replicas, carrying 400 requests a second. The Analysis pane will tell you whether it copes — and it does, with the busiest component around half loaded. It will not tell you that the queue makes writes **asynchronous**, so a user who posts something may not see it immediately, which is a product decision rather than an engineering one.',
    },
    {
      kind: 'prose',
      body:
        'The same goes for every structural choice. A cache trades freshness for load. A queue trades immediacy for resilience. Replicas trade cost for headroom. Splitting a service trades deployment simplicity for independent scaling. **Each is a trade, and naming both sides is the skill.**',
    },
    {
      kind: 'caution',
      body:
        'Nothing in this studio models failure, retries, timeouts, network partitions, cold starts, data consistency or operational burden — and those decide most real architectures. A design that this model rates highly can still be the wrong one, and a design it cannot evaluate at all may be right. The Assumptions panel lists the gaps; they are not a disclaimer but the actual boundary of what has been computed.',
    },
    {
      kind: 'prose',
      body:
        'The useful habit is to state the trade before the decision: *we are accepting X to get Y, and we will know it was wrong if Z*. That sentence survives contact with a real system in a way that a diagram does not.',
    },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'sys-04-x1',
      prompt:
        'A write queue makes the system absorb bursts without failing. What is the cost?',
      options: [
        { id: 'a', label: 'The write is no longer complete when the response is sent' },
        { id: 'b', label: 'Writes become slower' },
        { id: 'c', label: 'The database needs more capacity' },
        { id: 'd', label: 'There is no real cost at this scale' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'The response gets faster, which is part of the appeal. The work still has to happen, just not before the user is answered.',
        c: 'It needs less peak capacity, because the queue is smoothing the bursts. That is the point.',
        d: 'There is always a cost. Here it is that the user can be told "done" before it is done, and must be shown something honest if it later fails.',
      },
      hints: ['What has happened, and not happened, at the moment the user sees a response?'],
      explanation:
        'Asynchrony is the trade. The user is answered before the work is finished, so the interface must not claim more than it knows — which is the same honesty problem this whole product is built around.',
    },
    {
      kind: 'explain',
      id: 'sys-04-x2',
      prompt:
        'Your model says a design handles peak traffic comfortably. List three ways it could still fail in production.',
      modelAnswer:
        'A dependency could fail and every request retry, turning one slow component into a self-inflicted traffic multiplier — the model assumes nothing fails and nothing retries. Traffic could be far burstier than the average suggests, so a figure that is fine per second is not fine within a second. And the load could be uneven across replicas, or across data — one hot key or one large customer can saturate a single shard while the average looks healthy. I would add that the model ignores the network entirely, which in a real deployment is often most of the latency.',
      keyPoints: [
        'Retry storms: the model assumes no failures and no retries',
        'Burstiness: an average hides the peak within a second',
        'Uneven load: hot keys and uneven sharding',
        'The network is not modelled at all',
      ],
      hints: ['Read the Assumptions panel and turn each assumption into a failure.'],
      explanation:
        'Compare with the model answer and mark your own. Turning each stated assumption into "what if this is false" is the most reliable way to find what a model is hiding — and it works on any model, not just this one.',
    },
  ],
};

export const SYS_CURRICULUM: Curriculum<SysExercise> = {
  studioId: 'system-design',
  title: 'System Design',
  units: [
    {
      id: 'sys-u1',
      title: 'Load and capacity',
      summary: 'Arithmetic first, then the queue that turns a busy system into a slow one.',
      lessons: [capacity, queueing],
    },
    {
      id: 'sys-u2',
      title: 'Structure and trade-offs',
      summary: 'What a cache is for, and the questions no model answers.',
      lessons: [caching, tradeoffs],
    },
  ],
};

export const SYS_CONTENT_VERSION = 'sys-v0.1.0';
