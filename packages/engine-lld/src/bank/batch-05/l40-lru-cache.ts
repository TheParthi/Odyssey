import { lldCredit, t, type LldProblem } from '../types.js';

export type CacheOp =
  | { readonly op: 'config'; readonly capacity: number; readonly policy: 'lru' | 'fifo' }
  | { readonly op: 'put'; readonly key: string; readonly value: number; readonly at: number; readonly ttl?: number }
  | { readonly op: 'get'; readonly key: string; readonly at: number }
  | { readonly op: 'stats' };

class ListNode {
  prev: ListNode | null = null;
  next: ListNode | null = null;
  constructor(readonly key: string) {}
  /** Splices this node out of whatever list holds it. */
  unlink(): void {
    if (this.prev !== null) this.prev.next = this.next;
    if (this.next !== null) this.next.prev = this.prev;
    this.prev = null;
    this.next = null;
  }
}

/** Doubly linked list with sentinels: every operation is O(1). Head side = most recent. */
class DoublyLinkedList {
  private readonly head = new ListNode('<head>');
  private readonly tail = new ListNode('<tail>');
  constructor() {
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }
  addFront(n: ListNode): void {
    n.prev = this.head;
    n.next = this.head.next;
    if (this.head.next !== null) this.head.next.prev = n;
    this.head.next = n;
  }
  remove(n: ListNode): void {
    n.unlink();
  }
  last(): ListNode | null {
    const n = this.tail.prev;
    return n === this.head ? null : n;
  }
  keys(): string[] {
    const out: string[] = [];
    for (let n = this.head.next; n !== null && n !== this.tail; n = n.next) out.push(n.key);
    return out;
  }
}

/** Decides which key leaves when the cache is full. */
interface EvictionPolicy {
  readonly name: string;
  inserted(key: string): void;
  accessed(key: string): void;
  removed(key: string): void;
  victim(): string | null;
  order(): string[];
}

/** Shared bookkeeping: a list ordered newest-first and a map from key to node. */
abstract class ListPolicy implements EvictionPolicy {
  abstract readonly name: string;
  protected readonly list = new DoublyLinkedList();
  protected readonly nodes = new Map<string, ListNode>();
  inserted(key: string): void {
    const n = new ListNode(key);
    this.nodes.set(key, n);
    this.list.addFront(n);
  }
  removed(key: string): void {
    const n = this.nodes.get(key);
    if (n === undefined) return;
    this.list.remove(n);
    this.nodes.delete(key);
  }
  victim(): string | null {
    return this.list.last()?.key ?? null;
  }
  order(): string[] {
    return this.list.keys();
  }
  abstract accessed(key: string): void;
}

class LruPolicy extends ListPolicy {
  readonly name = 'LRU';
  /** Using a key makes it the most recent: move its node to the front. */
  override accessed(key: string): void {
    const n = this.nodes.get(key);
    if (n === undefined) return;
    this.list.remove(n);
    this.list.addFront(n);
  }
}

class FifoPolicy extends ListPolicy {
  readonly name = 'FIFO';
  override accessed(): void {
    // Insertion order only: reads and updates do not change who leaves first.
  }
}

class Entry {
  constructor(public value: number, public expiresAt: number | null) {}
  expired(at: number): boolean {
    return this.expiresAt !== null && at >= this.expiresAt;
  }
}

class Cache {
  private readonly entries = new Map<string, Entry>();
  private hits = 0;
  private misses = 0;
  private evictions = 0;
  private clock = 0;
  constructor(readonly capacity: number, private readonly policy: EvictionPolicy) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error('Capacity must be at least 1');
  }

  get(key: string, at: number): string {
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
    return `get ${key} → ${String(e.value)}`;
  }

  put(key: string, value: number, at: number, ttl: number | undefined): string {
    this.advance(at);
    if (ttl !== undefined && (!Number.isInteger(ttl) || ttl < 1)) throw new Error('TTL must be a positive whole number');
    const expiresAt = ttl === undefined ? null : at + ttl;
    const existing = this.entries.get(key);
    if (existing !== undefined) {
      existing.value = value;
      existing.expiresAt = expiresAt;
      this.policy.accessed(key);
      return `put ${key}=${String(value)} (updated)`;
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
    return `put ${key}=${String(value)}${note}`;
  }

  stats(): string {
    const keys = this.policy.order();
    return `hits ${String(this.hits)}, misses ${String(this.misses)}, evictions ${String(this.evictions)}, size ${String(keys.length)}${keys.length > 0 ? `: ${keys.join(', ')}` : ''}`;
  }

  private drop(key: string): void {
    this.entries.delete(key);
    this.policy.removed(key);
  }
  private advance(at: number): void {
    if (!Number.isInteger(at) || at < this.clock) throw new Error('Time must not go backwards');
    this.clock = at;
  }
}

function simulate(ops: ReadonlyArray<CacheOp>): string[] {
  let cache: Cache | null = null;
  const need = (): Cache => {
    if (cache === null) throw new Error('Configure the cache first');
    return cache;
  };
  return ops.map((o) => {
    switch (o.op) {
      case 'config': {
        const policy = o.policy === 'lru' ? new LruPolicy() : new FifoPolicy();
        cache = new Cache(o.capacity, policy);
        return `${policy.name} cache, capacity ${String(o.capacity)}`;
      }
      case 'put':
        return need().put(o.key, o.value, o.at, o.ttl);
      case 'get':
        return need().get(o.key, o.at);
      case 'stats':
        return need().stats();
    }
  });
}

const source = { number: 40, title: 'LRU Cache', level: 'Medium', origin: 'added-from-public-list' } as const;
const put = (key: string, value: number, at = 0, ttl?: number): CacheOp => (ttl === undefined ? { op: 'put', key, value, at } : { op: 'put', key, value, at, ttl });
const get = (key: string, at = 0): CacheOp => ({ op: 'get', key, at });

export const l40: LldProblem<ReadonlyArray<CacheOp>, string[]> = {
  id: 'lld-40',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — LRU cache', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/lru-cache.md' },
    { label: 'LeetCode 146 — LRU Cache (problem statement)', url: 'https://leetcode.com/problems/lru-cache/' },
  ]),
  statement:
    'Design an in-memory key–value cache with a fixed capacity and O(1) get and put. When full, an eviction policy picks the victim: least recently used (LRU) or first in, first out (FIFO). Entries may carry a time-to-live and expire lazily. The cache reports hits, misses, evictions and its contents from newest to oldest.',
  functional: ['get returns the value or a miss; put inserts or updates.', 'Evict by the configured policy when full.', 'Optional TTL per entry; expired entries count as misses.', 'Report statistics and order.'],
  nonFunctional: ['O(1) get, put and eviction.', 'Eviction policy swappable.', 'Deterministic time (passed in).'],
  clarifying: [
    { question: 'Does a put of an existing key count as use?', assumption: 'Yes for LRU (moves to front); FIFO ignores it.' },
    { question: 'Does a miss change order?', assumption: 'No.' },
    { question: 'Are expired entries purged in the background?', assumption: 'No; lazily on access (a full cache may still evict a live key while an expired one sits elsewhere — noted as an edge case).' },
  ],
  entities: [
    { name: 'Cache', responsibility: 'Facade: entries, statistics, TTL, capacity.' },
    { name: 'Entry', responsibility: 'Value and expiry time.' },
    { name: 'EvictionPolicy', responsibility: 'Tracks order and names the victim.' },
    { name: 'ListPolicy', responsibility: 'Shared list + map bookkeeping.' },
    { name: 'LruPolicy', responsibility: 'Moves used keys to the front.' },
    { name: 'FifoPolicy', responsibility: 'Keeps insertion order.' },
    { name: 'DoublyLinkedList', responsibility: 'O(1) add, remove, last.' },
    { name: 'ListNode', responsibility: 'One key in the list.' },
  ],
  relationships: [
    { from: 'Cache', to: 'Entry', kind: 'composition', multiplicity: '1 → 0..capacity', why: 'Stored values.' },
    { from: 'Cache', to: 'EvictionPolicy', kind: 'association', multiplicity: '1 → 1', why: 'Chooses victims.' },
    { from: 'ListPolicy', to: 'EvictionPolicy', kind: 'realization', multiplicity: '', why: 'Base for list-based policies.' },
    { from: 'LruPolicy', to: 'ListPolicy', kind: 'inheritance', multiplicity: '', why: 'Recency order.' },
    { from: 'FifoPolicy', to: 'ListPolicy', kind: 'inheritance', multiplicity: '', why: 'Insertion order.' },
    { from: 'ListPolicy', to: 'DoublyLinkedList', kind: 'composition', multiplicity: '1 → 1', why: 'The order itself.' },
    { from: 'DoublyLinkedList', to: 'ListNode', kind: 'composition', multiplicity: '1 → 0..*', why: 'Linked nodes plus sentinels.' },
  ],
  model: {
    types: [
      t('cache', 'Cache', 'class', ['get:caching', 'put:caching', 'stats:caching', '-drop:caching'], [['entries', 'entry'], ['policy', 'pol']]),
      t('entry', 'Entry', 'class', ['expired:expiry']),
      t('pol', 'EvictionPolicy', 'interface', ['inserted:order', 'accessed:order', 'removed:order', 'victim:order']),
      t('listpol', 'ListPolicy', 'abstract', ['inserted:order', 'removed:order', 'victim:order', 'order:order'], [['list', 'dll']], ['pol']),
      t('lru', 'LruPolicy', 'class', ['accessed:order'], [], ['listpol']),
      t('fifo', 'FifoPolicy', 'class', ['accessed:order'], [], ['listpol']),
      t('dll', 'DoublyLinkedList', 'class', ['addFront:list', 'remove:list', 'last:list', 'keys:list'], [['head', 'node']]),
      t('node', 'ListNode', 'class', ['unlink:list'], [['prev', null], ['next', null]]),
    ],
  },
  patterns: [
    { name: 'Hash map + doubly linked list', where: 'ListPolicy', why: 'The map finds a node in O(1); the list moves and removes it in O(1).' },
    { name: 'Strategy', where: 'EvictionPolicy (LRU, FIFO)', why: 'Different workloads favour different policies; the cache code does not change.' },
    { name: 'Sentinel nodes', where: 'DoublyLinkedList head/tail', why: 'No null checks for empty lists or end nodes.' },
  ],
  simulate,
  code: [
    { src: '/** Doubly linked list with sentinels: every operation is O(1). Head side = most recent. */', what: 'The order structure.', why: 'Arrays would make moves O(n).', how: 'Head and tail are dummy nodes.' },
    { src: '/** Using a key makes it the most recent: move its node to the front. */', what: 'LRU touch on every access.', why: 'The least recent is always at the tail.', how: 'Remove and re-add at the front.' },
    { src: '// Insertion order only: reads and updates do not change who leaves first.', what: 'FIFO touch is a no-op.', why: 'The only difference from LRU.', how: 'Same list, same victim rule.' },
    { src: '// Expiry is lazy: an entry is removed when someone reads it after its time.', what: 'Lazy TTL expiry on read.', why: 'No timer thread needed.', how: 'Counts as a miss.' },
    { src: 'const victim = this.policy.victim();', what: 'Ask the policy, not the map.', why: 'The cache does not know the ordering rule.', how: 'Then drop it from both structures.' },
  ],
  sample: [{ op: 'config', capacity: 2, policy: 'lru' }, put('a', 1), put('b', 2), get('a'), put('c', 3)],
  cases: [
    {
      name: 'LRU eviction after a read',
      kind: 'example',
      input: [{ op: 'config', capacity: 2, policy: 'lru' }, put('a', 1), put('b', 2), get('a'), put('c', 3), get('b'), get('c'), { op: 'stats' }],
      expected: ['LRU cache, capacity 2', 'put a=1', 'put b=2', 'get a → 1', 'put c=3 (evicted b)', 'get b → miss', 'get c → 3', 'hits 2, misses 1, evictions 1, size 2: c, a'],
      why: 'Reading a makes b the least recent, so c evicts b.',
    },
    {
      name: 'FIFO ignores reads and updates',
      kind: 'edge',
      input: [{ op: 'config', capacity: 2, policy: 'fifo' }, put('a', 1), put('b', 2), get('a'), put('c', 3), put('b', 20), put('d', 4), { op: 'stats' }],
      expected: ['FIFO cache, capacity 2', 'put a=1', 'put b=2', 'get a → 1', 'put c=3 (evicted a)', 'put b=20 (updated)', 'put d=4 (evicted b)', 'hits 1, misses 0, evictions 2, size 2: d, c'],
      why: 'The same steps under LRU would evict b first; FIFO evicts by arrival only.',
    },
    {
      name: 'TTL expiry frees space without eviction',
      kind: 'failure',
      input: [{ op: 'config', capacity: 2, policy: 'lru' }, put('a', 1, 0, 10), get('a', 5), get('a', 10), put('b', 2, 11), put('c', 3, 12), { op: 'stats' }],
      expected: ['LRU cache, capacity 2', 'put a=1', 'get a → 1', 'get a → miss (expired)', 'put b=2', 'put c=3', 'hits 1, misses 1, evictions 0, size 2: c, b'],
      why: 'An entry expires at put time + ttl; reading it then removes it, so no eviction is needed later.',
    },
  ],
  invalid: [
    { name: 'zero capacity', input: [{ op: 'config', capacity: 0, policy: 'lru' }], error: 'Capacity must be at least 1', why: 'Nothing could be stored.' },
    { name: 'use before config', input: [get('a')], error: 'Configure the cache first', why: 'No cache yet.' },
    { name: 'time travel', input: [{ op: 'config', capacity: 1, policy: 'lru' }, put('a', 1, 5), get('a', 3)], error: 'Time must not go backwards', why: 'Expiry needs ordered time.' },
  ],
  edgeCases: ['Capacity 1 (every new key evicts).', 'Updating a key when full (no eviction).', 'A full cache holding an expired entry that nobody read.', 'Reading the same key repeatedly.'],
  extensions: ['LFU policy with frequency buckets (still O(1)).', 'Eviction listener for write-back caches.', 'Thread safety with a lock or segmented caches.', 'Size-aware capacity (bytes, not entries).'],
  alternatives: [
    { name: 'Ordered map (insertion-ordered Map, delete and re-set to touch)', tradeoff: 'Short code in JavaScript; hides the data structure the interview wants to see.' },
    { name: 'Approximate LRU (sampling, like some databases)', tradeoff: 'Less memory and locking; not exact.' },
  ],
  tradeoffs: [
    { decision: 'Expiry', chose: 'Lazy on read', gaveUp: 'Freeing memory as soon as entries expire.' },
    { decision: 'Order', chose: 'Linked list owned by the policy', gaveUp: 'One structure shared by cache and policy.' },
  ],
  hints: ['Which structure finds a key in O(1)? Which moves an item to the front in O(1)?', 'What is the only difference between LRU and FIFO in code?', 'A map from key to list node, a doubly linked list with sentinels, and a policy whose accessed() moves (LRU) or does nothing (FIFO).'],
  rubric: [
    { dimension: 'Complexity', weak: 'O(n) scans.', solid: 'O(1) lookups.', strong: 'O(1) everything with map + DLL.' },
    { dimension: 'Correctness', weak: 'Order wrong on updates.', solid: 'Basic LRU.', strong: 'Updates, misses, expiry and capacity edge cases.' },
    { dimension: 'Design', weak: 'One class.', solid: 'Separate list.', strong: 'Policy strategy sharing list bookkeeping.' },
    { dimension: 'Observability', weak: 'None.', solid: 'Hit/miss counts.', strong: 'Counts plus order for debugging.' },
  ],
  requirementChanges: [
    { change: 'Evict the least frequently used.', impact: 'New policy.', response: 'An LfuPolicy with a map from frequency to list; victim from the lowest frequency.' },
    { change: 'Notify the database when a dirty entry is evicted.', impact: 'Side effect on eviction.', response: 'An eviction listener called by drop() for evictions only.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'LRU, capacity 2: put a, put b, put a (update), put c. Which key is evicted?', options: ['b', 'a', 'c'], answer: 0, why: 'Updating a made it recent; b is the least recent.' },
    { competency: 'conceptual', prompt: 'Why must the list be doubly linked?', answer: 'Removing a node from the middle needs its previous node; with prev pointers that is O(1).', why: 'Singly linked removal needs a scan.' },
  ],
};
