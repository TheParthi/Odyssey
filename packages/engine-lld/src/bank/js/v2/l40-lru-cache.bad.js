// Planted bug: among keys used equally often, the LFU victim is the most recently used one instead of the least recently used.
// LRU Cache (lld-40), v2: requirement change "Evict the least frequently used."
// Adds an LfuPolicy beside LRU and FIFO; the cache and the other policies are untouched.
// A map from key to entry, and an eviction policy that keeps its own doubly linked list.

class ListNode {
  constructor(key) {
    this.key = key;
    this.prev = null;
    this.next = null;
  }
  // Splices this node out of whatever list holds it.
  unlink() {
    if (this.prev !== null) this.prev.next = this.next;
    if (this.next !== null) this.next.prev = this.prev;
    this.prev = null;
    this.next = null;
  }
}

// Doubly linked list with sentinels: every operation is O(1). Head side = most recent.
class DoublyLinkedList {
  constructor() {
    this.head = new ListNode('<head>');
    this.tail = new ListNode('<tail>');
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }
  addFront(n) {
    n.prev = this.head;
    n.next = this.head.next;
    if (this.head.next !== null) this.head.next.prev = n;
    this.head.next = n;
  }
  remove(n) {
    n.unlink();
  }
  last() {
    const n = this.tail.prev;
    return n === this.head ? null : n;
  }
  keys() {
    const out = [];
    for (let n = this.head.next; n !== null && n !== this.tail; n = n.next) out.push(n.key);
    return out;
  }
}

// Shared bookkeeping: a list ordered newest-first and a map from key to node.
class ListPolicy {
  constructor() {
    this.list = new DoublyLinkedList();
    this.nodes = new Map();
  }
  inserted(key) {
    const n = new ListNode(key);
    this.nodes.set(key, n);
    this.list.addFront(n);
  }
  removed(key) {
    const n = this.nodes.get(key);
    if (n === undefined) return;
    this.list.remove(n);
    this.nodes.delete(key);
  }
  victim() {
    return this.list.last()?.key ?? null;
  }
  order() {
    return this.list.keys();
  }
}

class LruPolicy extends ListPolicy {
  constructor() {
    super();
    this.name = 'LRU';
  }
  // Using a key makes it the most recent: move its node to the front.
  accessed(key) {
    const n = this.nodes.get(key);
    if (n === undefined) return;
    this.list.remove(n);
    this.list.addFront(n);
  }
}

class FifoPolicy extends ListPolicy {
  constructor() {
    super();
    this.name = 'FIFO';
  }
  accessed() {
    // Insertion order only: reads and updates do not change who leaves first.
  }
}

// Least frequently used: each key counts its uses; the victim has the lowest count, and among
// equal counts the least recently used (the list is still kept newest-first).
class LfuPolicy extends ListPolicy {
  constructor() {
    super();
    this.name = 'LFU';
    this.uses = new Map();
  }
  inserted(key) {
    super.inserted(key);
    this.uses.set(key, 1);
  }
  removed(key) {
    super.removed(key);
    this.uses.delete(key);
  }
  accessed(key) {
    const n = this.nodes.get(key);
    if (n === undefined) return;
    this.uses.set(key, (this.uses.get(key) ?? 0) + 1);
    this.list.remove(n);
    this.list.addFront(n);
  }
  victim() {
    let best = null;
    for (let n = this.list.head.next; n !== null && n !== this.list.tail; n = n.next) {
      if (best === null || this.uses.get(n.key) < this.uses.get(best)) best = n.key;
    }
    return best;
  }
  order() {
    return this.list.keys().sort((a, b) => this.uses.get(b) - this.uses.get(a));
  }
}

class Entry {
  constructor(value, expiresAt) {
    this.value = value;
    this.expiresAt = expiresAt;
  }
  expired(at) {
    return this.expiresAt !== null && at >= this.expiresAt;
  }
}

class Cache {
  constructor(capacity, policy) {
    this.capacity = capacity;
    this.policy = policy;
    this.entries = new Map();
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
    this.clock = 0;
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error('Capacity must be at least 1');
  }

  get(key, at) {
    this.advance(at);
    const e = this.entries.get(key);
    if (e === undefined) {
      this.misses += 1;
      return `get ${key} → miss`;
    }
    // Expiry is lazy: an entry is removed when someone reads it after its time.
    if (e.expired(at)) {
      this.drop(key);
      this.misses += 1;
      return `get ${key} → miss (expired)`;
    }
    this.hits += 1;
    this.policy.accessed(key);
    return `get ${key} → ${e.value}`;
  }

  put(key, value, at, ttl) {
    this.advance(at);
    if (ttl !== undefined && (!Number.isInteger(ttl) || ttl < 1)) throw new Error('TTL must be a positive whole number');
    const expiresAt = ttl === undefined ? null : at + ttl;
    const existing = this.entries.get(key);
    if (existing !== undefined) {
      existing.value = value;
      existing.expiresAt = expiresAt;
      this.policy.accessed(key);
      return `put ${key}=${value} (updated)`;
    }
    let note = '';
    if (this.entries.size >= this.capacity) {
      const victim = this.policy.victim();
      if (victim !== null) {
        this.drop(victim);
        this.evictions += 1;
        note = ` (evicted ${victim})`;
      }
    }
    this.entries.set(key, new Entry(value, expiresAt));
    this.policy.inserted(key);
    return `put ${key}=${value}${note}`;
  }

  stats() {
    const keys = this.policy.order();
    return `hits ${this.hits}, misses ${this.misses}, evictions ${this.evictions}, size ${keys.length}${keys.length > 0 ? `: ${keys.join(', ')}` : ''}`;
  }

  drop(key) {
    this.entries.delete(key);
    this.policy.removed(key);
  }
  advance(at) {
    if (!Number.isInteger(at) || at < this.clock) throw new Error('Time must not go backwards');
    this.clock = at;
  }
}

function simulate(script) {
  let cache = null;
  const need = () => {
    if (cache === null) throw new Error('Configure the cache first');
    return cache;
  };
  return script.map((o) => {
    switch (o.op) {
      case 'config': {
        const make = { lru: () => new LruPolicy(), fifo: () => new FifoPolicy(), lfu: () => new LfuPolicy() }[o.policy];
        if (make === undefined) throw new Error(`Unknown policy ${o.policy}`);
        const policy = make();
        cache = new Cache(o.capacity, policy);
        return `${policy.name} cache, capacity ${o.capacity}`;
      }
      case 'put':
        return need().put(o.key, o.value, o.at, o.ttl);
      case 'get':
        return need().get(o.key, o.at);
      case 'stats':
        return need().stats();
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
