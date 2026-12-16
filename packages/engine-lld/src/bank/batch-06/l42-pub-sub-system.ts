import { lldCredit, t, type LldProblem } from '../types.js';

export interface AttrMatch {
  readonly key: string;
  readonly value: string;
}

export type PubSubOp =
  | { readonly op: 'topic'; readonly name: string }
  | { readonly op: 'subscribe'; readonly sub: string; readonly topic: string; readonly filter?: AttrMatch; readonly fromStart?: boolean }
  | { readonly op: 'publish'; readonly topic: string; readonly body: string; readonly attrs?: Readonly<Record<string, string>> }
  | { readonly op: 'pull'; readonly sub: string }
  | { readonly op: 'ack'; readonly sub: string }
  | { readonly op: 'nack'; readonly sub: string }
  | { readonly op: 'unsubscribe'; readonly sub: string }
  | { readonly op: 'stats'; readonly sub: string }
  | { readonly op: 'dlq' };

const MAX_ATTEMPTS = 3;

class Message {
  constructor(readonly id: string, readonly topic: string, readonly body: string, private readonly attrs: Readonly<Record<string, string>>) {}
  attr(key: string): string | undefined {
    return this.attrs[key];
  }
}

/** Decides whether a subscription wants a message. */
interface MessageFilter {
  matches(m: Message): boolean;
  describe(): string;
}

class AcceptAll implements MessageFilter {
  matches(): boolean {
    return true;
  }
  describe(): string {
    return 'all messages';
  }
}

class AttributeFilter implements MessageFilter {
  constructor(private readonly key: string, private readonly value: string) {}
  matches(m: Message): boolean {
    return m.attr(this.key) === this.value;
  }
  describe(): string {
    return `only ${this.key}=${this.value}`;
  }
}

class DeadLetterQueue {
  private readonly items: Array<{ readonly sub: string; readonly msg: Message }> = [];
  add(sub: string, msg: Message): void {
    this.items.push({ sub, msg });
  }
  list(): string {
    return this.items.length === 0 ? 'dead letters: none' : `dead letters: ${this.items.map((x) => `${x.sub}/${x.msg.id} "${x.msg.body}"`).join(', ')}`;
  }
}

/** One consumer's own queue: each subscription gets every matching message, independently of the others. */
class Subscription {
  private readonly queue: Message[] = [];
  private inFlight: Message | null = null;
  private readonly attempts = new Map<string, number>();
  private acked = 0;
  private dead = 0;
  constructor(readonly name: string, readonly topic: string, readonly filter: MessageFilter) {}

  offer(m: Message): boolean {
    if (!this.filter.matches(m)) return false;
    this.queue.push(m);
    return true;
  }
  pull(): string {
    if (this.inFlight !== null) return `refused: ${this.name} must ack or nack ${this.inFlight.id} first`;
    const m = this.queue.shift();
    if (m === undefined) return `${this.name}: nothing to pull`;
    const n = (this.attempts.get(m.id) ?? 0) + 1;
    this.attempts.set(m.id, n);
    this.inFlight = m;
    return `${this.name} ← ${m.id} "${m.body}" (attempt ${String(n)})`;
  }
  ack(): string {
    const m = this.inFlight;
    if (m === null) return `refused: ${this.name} has nothing in flight`;
    this.inFlight = null;
    this.acked += 1;
    return `${this.name} acked ${m.id}`;
  }
  nack(dlq: DeadLetterQueue): string {
    const m = this.inFlight;
    if (m === null) return `refused: ${this.name} has nothing in flight`;
    this.inFlight = null;
    const n = this.attempts.get(m.id) ?? 0;
    if (n >= MAX_ATTEMPTS) {
      dlq.add(this.name, m);
      this.dead += 1;
      return `${this.name} nacked ${m.id}; dead-lettered after ${String(n)} attempts`;
    }
    // Back to the head, not the tail, so this subscription still sees messages in publish order.
    this.queue.unshift(m);
    return `${this.name} nacked ${m.id}; redeliver (attempt ${String(n)} of ${String(MAX_ATTEMPTS)})`;
  }
  undelivered(): number {
    return this.queue.length + (this.inFlight === null ? 0 : 1);
  }
  stats(): string {
    return `${this.name}: ${String(this.queue.length)} queued, ${this.inFlight === null ? '0' : '1'} in flight, ${String(this.acked)} acked, ${String(this.dead)} dead-lettered`;
  }
}

class Topic {
  private readonly log: Message[] = [];
  readonly subscribers: Subscription[] = [];
  constructor(readonly name: string) {}
  append(m: Message): string[] {
    this.log.push(m);
    return this.subscribers.filter((s) => s.offer(m)).map((s) => s.name);
  }
  retained(): ReadonlyArray<Message> {
    return this.log;
  }
}

class Broker {
  private readonly topics = new Map<string, Topic>();
  private readonly subs = new Map<string, Subscription>();
  private readonly dlq = new DeadLetterQueue();
  private seq = 0;

  createTopic(name: string): string {
    if (this.topics.has(name)) return `refused: topic ${name} exists`;
    this.topics.set(name, new Topic(name));
    return `topic ${name} created`;
  }
  subscribe(name: string, topicName: string, filter: AttrMatch | undefined, fromStart: boolean): string {
    const topic = this.topic(topicName);
    if (this.subs.has(name)) return `refused: subscription ${name} exists`;
    const s = new Subscription(name, topicName, filter === undefined ? new AcceptAll() : new AttributeFilter(filter.key, filter.value));
    let replayed = 0;
    if (fromStart) for (const m of topic.retained()) if (s.offer(m)) replayed += 1;
    topic.subscribers.push(s);
    this.subs.set(name, s);
    return `${name} subscribed to ${topicName} (${s.filter.describe()})${fromStart ? `; replayed ${String(replayed)}` : ''}`;
  }
  publish(topicName: string, body: string, attrs: Readonly<Record<string, string>>): string {
    const topic = this.topic(topicName);
    this.seq += 1;
    const to = topic.append(new Message(`m${String(this.seq)}`, topicName, body, attrs));
    return `m${String(this.seq)} on ${topicName} → ${to.length === 0 ? 'no subscribers' : to.join(', ')}`;
  }
  unsubscribe(name: string): string {
    const s = this.sub(name);
    const topic = this.topic(s.topic);
    topic.subscribers.splice(topic.subscribers.indexOf(s), 1);
    this.subs.delete(name);
    return `${name} unsubscribed (${String(s.undelivered())} undelivered dropped)`;
  }
  sub(name: string): Subscription {
    const s = this.subs.get(name);
    if (s === undefined) throw new Error(`Unknown subscription ${name}`);
    return s;
  }
  deadLetters(): DeadLetterQueue {
    return this.dlq;
  }
  private topic(name: string): Topic {
    const x = this.topics.get(name);
    if (x === undefined) throw new Error(`Unknown topic ${name}`);
    return x;
  }
}

function simulate(ops: ReadonlyArray<PubSubOp>): string[] {
  const b = new Broker();
  return ops.map((o) => {
    switch (o.op) {
      case 'topic':
        return b.createTopic(o.name);
      case 'subscribe':
        return b.subscribe(o.sub, o.topic, o.filter, o.fromStart ?? false);
      case 'publish':
        return b.publish(o.topic, o.body, o.attrs ?? {});
      case 'pull':
        return b.sub(o.sub).pull();
      case 'ack':
        return b.sub(o.sub).ack();
      case 'nack':
        return b.sub(o.sub).nack(b.deadLetters());
      case 'unsubscribe':
        return b.unsubscribe(o.sub);
      case 'stats':
        return b.sub(o.sub).stats();
      case 'dlq':
        return b.deadLetters().list();
    }
  });
}

const source = { number: 42, title: 'Pub Sub System', level: 'Medium', origin: 'added-from-public-list' } as const;

export const l42: LldProblem<ReadonlyArray<PubSubOp>, string[]> = {
  id: 'lld-42',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — pub-sub system', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/pub-sub-system.md' },
    { label: 'techinterview.org — LLD pub-sub / event system', url: 'https://techinterview.org/lld-pub-sub-event-system/' },
  ]),
  statement:
    'Design an in-process publish/subscribe broker: publishers send messages with attributes to named topics; each subscription has its own queue, an optional attribute filter, and can replay the retained log when it joins. Consumers pull one message at a time and must acknowledge it; a negative acknowledgement redelivers in order, and after three failed attempts the message goes to a dead-letter queue.',
  functional: ['Create topics; subscribe with an optional filter and optional replay from the start.', 'Publish to every matching subscription.', 'Pull, ack and nack with redelivery in order.', 'Dead-letter after three attempts.', 'Unsubscribe (dropping its backlog); stats per subscription.'],
  nonFunctional: ['Subscribers are independent: a slow one never blocks another.', 'Order is kept per subscription, even across redelivery.', 'At-least-once delivery.'],
  clarifying: [
    { question: 'Push or pull?', assumption: 'Pull, one message in flight per subscription (keeps order simple).' },
    { question: 'Does a new subscriber see old messages?', assumption: 'Only if it asks to replay; the topic retains its log.' },
    { question: 'Do filtered-out messages count anywhere?', assumption: 'No; they are never queued for that subscription.' },
  ],
  entities: [
    { name: 'Broker', responsibility: 'Topics, subscriptions, ids; entry point.' },
    { name: 'Topic', responsibility: 'Retained log and fan-out to subscribers.' },
    { name: 'Message', responsibility: 'Id, body, attributes.' },
    { name: 'Subscription', responsibility: 'Own queue, in-flight message, attempts, counters.' },
    { name: 'MessageFilter', responsibility: 'Decides which messages a subscription wants.' },
    { name: 'AcceptAll', responsibility: 'Takes everything.' },
    { name: 'AttributeFilter', responsibility: 'Takes messages with key = value.' },
    { name: 'DeadLetterQueue', responsibility: 'Messages that failed too often, for inspection.' },
  ],
  relationships: [
    { from: 'Broker', to: 'Topic', kind: 'composition', multiplicity: '1 → 0..*', why: 'Named channels.' },
    { from: 'Topic', to: 'Message', kind: 'composition', multiplicity: '1 → 0..* (log)', why: 'Retained for replay.' },
    { from: 'Topic', to: 'Subscription', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Fan-out targets.' },
    { from: 'Subscription', to: 'Message', kind: 'association', multiplicity: '0..* → 0..*', why: 'Queued and in-flight messages.' },
    { from: 'Subscription', to: 'MessageFilter', kind: 'association', multiplicity: '1 → 1', why: 'What this consumer wants.' },
    { from: 'AcceptAll', to: 'MessageFilter', kind: 'realization', multiplicity: '', why: 'No filtering at all.' },
    { from: 'AttributeFilter', to: 'MessageFilter', kind: 'realization', multiplicity: '', why: 'Single attribute equality.' },
    { from: 'Broker', to: 'DeadLetterQueue', kind: 'composition', multiplicity: '1 → 1', why: 'Shared parking place for poison messages.' },
    { from: 'Subscription', to: 'DeadLetterQueue', kind: 'dependency', multiplicity: '', why: 'nack hands poison messages over.' },
  ],
  model: {
    types: [
      t('broker', 'Broker', 'class', ['createTopic:routing', 'subscribe:routing', 'publish:routing', 'unsubscribe:routing', 'sub:routing'], [['topics', 'topic'], ['dlq', 'dlq']]),
      t('topic', 'Topic', 'class', ['append:routing', 'retained:retention'], [['log', 'msg'], ['subscribers', 'sub']]),
      t('msg', 'Message', 'class', ['attr:data']),
      t('sub', 'Subscription', 'class', ['offer:delivery', 'pull:delivery', 'ack:delivery', 'nack:delivery', 'stats:delivery'], [['queue', 'msg'], ['filter', 'filter']]),
      t('filter', 'MessageFilter', 'interface', ['matches:filtering', 'describe:filtering']),
      t('all', 'AcceptAll', 'class', ['matches:filtering'], [], ['filter']),
      t('attr', 'AttributeFilter', 'class', ['matches:filtering'], [], ['filter']),
      t('dlq', 'DeadLetterQueue', 'class', ['add:failure', 'list:failure']),
    ],
  },
  patterns: [
    { name: 'Observer (publish/subscribe)', where: 'Topic.append → Subscription.offer', why: 'Publishers do not know who listens.' },
    { name: 'Strategy', where: 'MessageFilter', why: 'New filter kinds (prefix, any-of) without touching delivery.' },
    { name: 'Dead-letter queue', where: 'Subscription.nack', why: 'A poison message must not block everything behind it forever.' },
  ],
  simulate,
  code: [
    { src: '/** One consumer\'s own queue: each subscription gets every matching message, independently of the others. */', what: 'Per-subscription queues.', why: 'A slow consumer only delays itself.', how: 'Topic fans each message out to every matching queue.' },
    { src: 'if (this.inFlight !== null) return `refused: ${this.name} must ack or nack ${this.inFlight.id} first`;', what: 'One message in flight.', why: 'Guarantees order without reordering logic.', how: 'A consumer wanting throughput would use several subscriptions.' },
    { src: 'if (n >= MAX_ATTEMPTS) {', what: 'Poison message detection.', why: 'Endless redelivery would stall the queue.', how: 'Attempts are counted per message, per subscription.' },
    { src: '// Back to the head, not the tail, so this subscription still sees messages in publish order.', what: 'Ordered redelivery.', why: 'Requeue at the tail would let later messages overtake.', how: 'unshift instead of push.' },
    { src: 'if (fromStart) for (const m of topic.retained()) if (s.offer(m)) replayed += 1;', what: 'Replay on join.', why: 'New consumers can rebuild state from history.', how: 'The same filter applies to replayed messages.' },
  ],
  sample: [{ op: 'topic', name: 'orders' }, { op: 'subscribe', sub: 'audit', topic: 'orders' }, { op: 'publish', topic: 'orders', body: 'order 7 placed' }],
  cases: [
    {
      name: 'filtered fan-out and pull/ack',
      kind: 'example',
      input: [
        { op: 'topic', name: 'orders' },
        { op: 'subscribe', sub: 'billing', topic: 'orders', filter: { key: 'type', value: 'paid' } },
        { op: 'subscribe', sub: 'audit', topic: 'orders' },
        { op: 'publish', topic: 'orders', body: 'order 7 placed', attrs: { type: 'placed' } },
        { op: 'publish', topic: 'orders', body: 'order 7 paid', attrs: { type: 'paid' } },
        { op: 'pull', sub: 'billing' },
        { op: 'ack', sub: 'billing' },
        { op: 'pull', sub: 'audit' },
        { op: 'pull', sub: 'audit' },
        { op: 'ack', sub: 'audit' },
        { op: 'stats', sub: 'audit' },
      ],
      expected: [
        'topic orders created',
        'billing subscribed to orders (only type=paid)',
        'audit subscribed to orders (all messages)',
        'm1 on orders → audit',
        'm2 on orders → billing, audit',
        'billing ← m2 "order 7 paid" (attempt 1)',
        'billing acked m2',
        'audit ← m1 "order 7 placed" (attempt 1)',
        'refused: audit must ack or nack m1 first',
        'audit acked m1',
        'audit: 1 queued, 0 in flight, 1 acked, 0 dead-lettered',
      ],
      why: 'billing only receives the paid event; audit receives both and must finish m1 before pulling m2.',
    },
    {
      name: 'replay for a late subscriber, unsubscribe drops its backlog',
      kind: 'edge',
      input: [
        { op: 'topic', name: 'news' },
        { op: 'publish', topic: 'news', body: 'a' },
        { op: 'publish', topic: 'news', body: 'b' },
        { op: 'subscribe', sub: 'late', topic: 'news', fromStart: true },
        { op: 'subscribe', sub: 'live', topic: 'news' },
        { op: 'publish', topic: 'news', body: 'c' },
        { op: 'pull', sub: 'late' },
        { op: 'pull', sub: 'live' },
        { op: 'unsubscribe', sub: 'late' },
        { op: 'stats', sub: 'live' },
        { op: 'topic', name: 'news' },
      ],
      expected: [
        'topic news created',
        'm1 on news → no subscribers',
        'm2 on news → no subscribers',
        'late subscribed to news (all messages); replayed 2',
        'live subscribed to news (all messages)',
        'm3 on news → late, live',
        'late ← m1 "a" (attempt 1)',
        'live ← m3 "c" (attempt 1)',
        'late unsubscribed (3 undelivered dropped)',
        'live: 0 queued, 1 in flight, 0 acked, 0 dead-lettered',
        'refused: topic news exists',
      ],
      why: 'late replays m1 and m2 from the retained log; live only sees what is published after it joins.',
    },
    {
      name: 'nack redelivers in order, then dead-letters',
      kind: 'failure',
      input: [
        { op: 'topic', name: 'jobs' },
        { op: 'subscribe', sub: 'worker', topic: 'jobs' },
        { op: 'publish', topic: 'jobs', body: 'resize img' },
        { op: 'publish', topic: 'jobs', body: 'send mail' },
        { op: 'pull', sub: 'worker' },
        { op: 'nack', sub: 'worker' },
        { op: 'pull', sub: 'worker' },
        { op: 'nack', sub: 'worker' },
        { op: 'pull', sub: 'worker' },
        { op: 'nack', sub: 'worker' },
        { op: 'pull', sub: 'worker' },
        { op: 'ack', sub: 'worker' },
        { op: 'ack', sub: 'worker' },
        { op: 'pull', sub: 'worker' },
        { op: 'stats', sub: 'worker' },
        { op: 'dlq' },
      ],
      expected: [
        'topic jobs created',
        'worker subscribed to jobs (all messages)',
        'm1 on jobs → worker',
        'm2 on jobs → worker',
        'worker ← m1 "resize img" (attempt 1)',
        'worker nacked m1; redeliver (attempt 1 of 3)',
        'worker ← m1 "resize img" (attempt 2)',
        'worker nacked m1; redeliver (attempt 2 of 3)',
        'worker ← m1 "resize img" (attempt 3)',
        'worker nacked m1; dead-lettered after 3 attempts',
        'worker ← m2 "send mail" (attempt 1)',
        'worker acked m2',
        'refused: worker has nothing in flight',
        'worker: nothing to pull',
        'worker: 0 queued, 0 in flight, 1 acked, 1 dead-lettered',
        'dead letters: worker/m1 "resize img"',
      ],
      why: 'm1 stays ahead of m2 while it is retried; after the third failure it is parked so m2 can flow.',
    },
  ],
  invalid: [
    { name: 'publish to an unknown topic', input: [{ op: 'publish', topic: 'nope', body: 'x' }], error: 'Unknown topic', why: 'Topics must be created first.' },
    { name: 'pull for an unknown subscription', input: [{ op: 'pull', sub: 'ghost' }], error: 'Unknown subscription', why: 'Nobody subscribed under that name.' },
  ],
  edgeCases: ['A message matching no subscription (still retained for replay).', 'Ack with nothing in flight.', 'Unsubscribe with a message in flight.', 'Replay through a filter.'],
  extensions: ['Visibility timeout: an un-acked message returns automatically.', 'Partitions with consumer groups for parallelism.', 'Retention limits by count or age.', 'Push delivery with back-pressure.'],
  alternatives: [
    { name: 'Single shared queue per topic (competing consumers)', tradeoff: 'Load-balances work; each message reaches only one consumer.' },
    { name: 'Offset per subscription into the topic log (Kafka style)', tradeoff: 'No per-subscription copies; filtering and per-message retries are harder.' },
  ],
  tradeoffs: [
    { decision: 'In-flight limit', chose: 'One per subscription', gaveUp: 'Throughput within one subscription.' },
    { decision: 'Delivery', chose: 'At-least-once', gaveUp: 'Exactly-once (consumers must be idempotent).' },
  ],
  hints: ['Should two subscribers share one queue or have their own?', 'Where does a nacked message go so order is kept?', 'Topic with a log and subscriber list, Subscription with its own queue/in-flight/attempts, filters as strategies, a dead-letter queue after N attempts.'],
  rubric: [
    { dimension: 'Fan-out', weak: 'Single queue.', solid: 'Queue per subscriber.', strong: 'Per-subscriber queues with filters and replay.' },
    { dimension: 'Reliability', weak: 'Fire and forget.', solid: 'Ack.', strong: 'Ack/nack, ordered redelivery, dead letters.' },
    { dimension: 'Isolation', weak: 'Slow consumer blocks all.', solid: 'Separate queues.', strong: 'Separate queues and per-subscription attempt counts.' },
    { dimension: 'Design', weak: 'One class.', solid: 'Broker/Topic split.', strong: 'Observer fan-out, filter Strategy, DLQ.' },
  ],
  requirementChanges: [
    { change: 'Multiple workers share one subscription.', impact: 'Competing consumers.', response: 'Allow several in-flight messages tracked by consumer id; order then holds only per key.' },
    { change: 'Filter on several attributes.', impact: 'Richer filters.', response: 'An AllOf filter composed of AttributeFilters (Composite).' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'A worker nacks m1 (attempt 1) while m2 is queued. What does its next pull return?', options: ['m1, attempt 2', 'm2, attempt 1', 'nothing'], answer: 0, why: 'Nacked messages go back to the head to keep order.' },
    { competency: 'conceptual', prompt: 'Why is a dead-letter queue needed with at-least-once delivery?', answer: 'Without it a message that always fails is redelivered forever and blocks every message behind it.', why: 'Poison messages.' },
  ],
};
