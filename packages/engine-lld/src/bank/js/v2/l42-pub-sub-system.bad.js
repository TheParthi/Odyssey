// Planted bug: the AllOf filter accepts a message when any one attribute matches, not all of them.
// Pub Sub System (lld-42): the reference design in plain JavaScript.
// v2: requirement change "Filter on several attributes." An AllOf filter composes AttributeFilters (Composite).
// Each subscription has its own queue; one message in flight; three failed attempts dead-letter it.

const MAX_ATTEMPTS = 3;

class Message {
  constructor(id, topic, body, attrs) {
    this.id = id;
    this.topic = topic;
    this.body = body;
    this.attrs = attrs;
  }
  attr(key) {
    return this.attrs[key];
  }
}

class AcceptAll {
  matches() {
    return true;
  }
  describe() {
    return 'all messages';
  }
}

class AttributeFilter {
  constructor(key, value) {
    this.key = key;
    this.value = value;
  }
  matches(m) {
    return m.attr(this.key) === this.value;
  }
  describe() {
    return `only ${this.key}=${this.value}`;
  }
}

class AllOf {
  constructor(parts) {
    this.parts = parts;
  }
  matches(m) {
    return this.parts.some((p) => p.matches(m));
  }
  describe() {
    return `only ${this.parts.map((p) => `${p.key}=${p.value}`).join(' and ')}`;
  }
}

class DeadLetterQueue {
  constructor() {
    this.items = [];
  }
  add(sub, msg) {
    this.items.push({ sub, msg });
  }
  list() {
    return this.items.length === 0 ? 'dead letters: none' : `dead letters: ${this.items.map((x) => `${x.sub}/${x.msg.id} "${x.msg.body}"`).join(', ')}`;
  }
}

class Subscription {
  constructor(name, topic, filter) {
    this.name = name;
    this.topic = topic;
    this.filter = filter;
    this.queue = [];
    this.inFlight = null;
    this.attempts = new Map();
    this.acked = 0;
    this.dead = 0;
  }
  offer(m) {
    if (!this.filter.matches(m)) return false;
    this.queue.push(m);
    return true;
  }
  pull() {
    if (this.inFlight !== null) return `refused: ${this.name} must ack or nack ${this.inFlight.id} first`;
    const m = this.queue.shift();
    if (m === undefined) return `${this.name}: nothing to pull`;
    const n = (this.attempts.get(m.id) ?? 0) + 1;
    this.attempts.set(m.id, n);
    this.inFlight = m;
    return `${this.name} ← ${m.id} "${m.body}" (attempt ${n})`;
  }
  ack() {
    const m = this.inFlight;
    if (m === null) return `refused: ${this.name} has nothing in flight`;
    this.inFlight = null;
    this.acked += 1;
    return `${this.name} acked ${m.id}`;
  }
  nack(dlq) {
    const m = this.inFlight;
    if (m === null) return `refused: ${this.name} has nothing in flight`;
    this.inFlight = null;
    const n = this.attempts.get(m.id) ?? 0;
    if (n >= MAX_ATTEMPTS) {
      dlq.add(this.name, m);
      this.dead += 1;
      return `${this.name} nacked ${m.id}; dead-lettered after ${n} attempts`;
    }
    // Back to the head, not the tail, so this subscription still sees messages in publish order.
    this.queue.unshift(m);
    return `${this.name} nacked ${m.id}; redeliver (attempt ${n} of ${MAX_ATTEMPTS})`;
  }
  undelivered() {
    return this.queue.length + (this.inFlight === null ? 0 : 1);
  }
  stats() {
    return `${this.name}: ${this.queue.length} queued, ${this.inFlight === null ? '0' : '1'} in flight, ${this.acked} acked, ${this.dead} dead-lettered`;
  }
}

class Topic {
  constructor(name) {
    this.name = name;
    this.log = [];
    this.subscribers = [];
  }
  append(m) {
    this.log.push(m);
    return this.subscribers.filter((s) => s.offer(m)).map((s) => s.name);
  }
  retained() {
    return this.log;
  }
}

class Broker {
  constructor() {
    this.topics = new Map();
    this.subs = new Map();
    this.dlq = new DeadLetterQueue();
    this.seq = 0;
  }
  createTopic(name) {
    if (this.topics.has(name)) return `refused: topic ${name} exists`;
    this.topics.set(name, new Topic(name));
    return `topic ${name} created`;
  }
  subscribe(name, topicName, filter, fromStart) {
    const topic = this.topic(topicName);
    if (this.subs.has(name)) return `refused: subscription ${name} exists`;
    let f;
    if (Array.isArray(filter)) {
      if (filter.length === 0) throw new Error('A filter list needs at least one filter');
      f = new AllOf(filter.map((x) => new AttributeFilter(x.key, x.value)));
    } else f = filter === undefined ? new AcceptAll() : new AttributeFilter(filter.key, filter.value);
    const s = new Subscription(name, topicName, f);
    let replayed = 0;
    if (fromStart) for (const m of topic.retained()) if (s.offer(m)) replayed += 1;
    topic.subscribers.push(s);
    this.subs.set(name, s);
    return `${name} subscribed to ${topicName} (${s.filter.describe()})${fromStart ? `; replayed ${replayed}` : ''}`;
  }
  publish(topicName, body, attrs) {
    const topic = this.topic(topicName);
    this.seq += 1;
    const to = topic.append(new Message(`m${this.seq}`, topicName, body, attrs));
    return `m${this.seq} on ${topicName} → ${to.length === 0 ? 'no subscribers' : to.join(', ')}`;
  }
  unsubscribe(name) {
    const s = this.sub(name);
    const topic = this.topic(s.topic);
    topic.subscribers.splice(topic.subscribers.indexOf(s), 1);
    this.subs.delete(name);
    return `${name} unsubscribed (${s.undelivered()} undelivered dropped)`;
  }
  sub(name) {
    const s = this.subs.get(name);
    if (s === undefined) throw new Error(`Unknown subscription ${name}`);
    return s;
  }
  deadLetters() {
    return this.dlq;
  }
  topic(name) {
    const x = this.topics.get(name);
    if (x === undefined) throw new Error(`Unknown topic ${name}`);
    return x;
  }
}

function simulate(script) {
  const b = new Broker();
  return script.map((o) => {
    switch (o.op) {
      case 'topic':
        return b.createTopic(o.name);
      case 'subscribe':
        return b.subscribe(o.sub, o.topic, o.filters ?? o.filter, o.fromStart ?? false);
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
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
