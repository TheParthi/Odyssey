import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface TopicInput {
  readonly subscriptions: ReadonlyArray<{ readonly client: string; readonly filter: string }>;
  readonly topic: string;
}

function validate(filter: string): string[] {
  const levels = filter.split('/');
  levels.forEach((l, i) => {
    if (l.includes('#') && (l !== '#' || i !== levels.length - 1)) throw new Error(`Invalid filter ${filter}: # must be a whole, final level`);
    if (l.includes('+') && l !== '+') throw new Error(`Invalid filter ${filter}: + must be a whole level`);
  });
  return levels;
}

function matches(filter: ReadonlyArray<string>, topic: ReadonlyArray<string>): boolean {
  for (let i = 0; i < filter.length; i++) {
    const f = filter[i];
    if (f === '#') return true;
    const t = topic[i];
    if (t === undefined) return false;
    if (f !== '+' && f !== t) return false;
  }
  return filter.length === topic.length;
}

export function solve(input: TopicInput, rec: Recorder): ReadonlyArray<string> {
  if (input.topic === '' || /[+#]/.test(input.topic)) throw new Error('A published topic must be non-empty and contain no wildcards');
  const topic = input.topic.split('/');
  const out = new Set<string>();
  for (const s of input.subscriptions) {
    const ok = matches(validate(s.filter), topic);
    if (ok) out.add(s.client);
    rec.step(`${s.client} "${s.filter}" ${ok ? 'matches' : 'does not match'} "${input.topic}"`, { client: s.client, ok });
  }
  return [...out].sort();
}

const subs = [
  { client: 'c1', filter: 'sensors/+/temp' },
  { client: 'c2', filter: 'sensors/#' },
  { client: 'c3', filter: 'sensors/room1/humidity' },
  { client: 'c4', filter: '+/room1/temp' },
];

export const p042: BankProblem<TopicInput, ReadonlyArray<string>> = {
  id: 'sd-042',
  source: { number: 42, title: 'Match Pub/Sub Topic Subscriptions', section: 'Communication Patterns', topics: ['Pub/Sub', 'Topic Routing', 'String'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(42, 'Match Pub/Sub Topic Subscriptions', 'Communication Patterns'),
  statement:
    'Topics are "/"-separated levels. In a subscription filter, "+" matches exactly one level and "#" (only as the last level) matches any number of remaining levels, including none ("a/#" matches "a"). Given subscriptions and a published topic, return the clients to deliver to (sorted, once each). ' +
    'Refuse filters with misplaced wildcards and published topics that contain wildcards.',
  scenario: 'Thousands of IoT sensors publish to topics like sensors/room1/temp. Dashboards subscribe with wildcards; the broker must route each message to exactly the right subscribers.',
  requirements: ['Wildcard rules as stated.', 'Exact-length match without #.', 'Deduplicate clients.'],
  constraints: ['Linear scan of subscriptions (no trie).'],
  input: '{ subscriptions: [{ client, filter }], topic }',
  output: 'string[] — matching clients',
  concepts: ['topic-based routing', 'single- vs multi-level wildcards', 'fan-out', 'filter validation'],
  prerequisites: ['String splitting'],
  intuition: 'Compare level by level: "+" accepts any one level, "#" accepts the rest.',
  algorithm: ['Validate each filter.', 'Walk levels: # → match; + → any; else equal.', 'Lengths must agree without #.'],
  pseudocode: ['for i, f in levels(filter): if f == "#": return true; if i >= len(topic) or (f != "+" and f != topic[i]): return false', 'return len(filter) == len(topic)'],
  solve,
  code: [
    { src: "if (l.includes('#') && (l !== '#' || i !== levels.length - 1)) throw new Error", what: 'Validates #.', why: 'A # in the middle would be ambiguous.', how: 'Whole level, last position.' },
    { src: "if (f === '#') return true;", what: 'Multi-level wildcard.', why: 'Matches everything below, and the parent itself.', how: 'Stops comparing.' },
    { src: "if (f !== '+' && f !== t) return false;", what: 'Level comparison.', why: '+ accepts any single level; literals must be equal.', how: 'Level by level.' },
    { src: 'return filter.length === topic.length;', what: 'No extra levels.', why: '"a/+" must not match "a/b/c".', how: 'Same number of levels.', alternative: 'Brokers index filters in a trie so matching costs O(levels), not O(subscriptions).' },
  ],
  sample: { subscriptions: subs, topic: 'sensors/room1/temp' },
  cases: [
    { name: 'room temperature', kind: 'example', input: { subscriptions: subs, topic: 'sensors/room1/temp' }, expected: ['c1', 'c2', 'c4'], why: 'c3 wants humidity.' },
    { name: '# matches the parent', kind: 'edge', input: { subscriptions: subs, topic: 'sensors' }, expected: ['c2'], why: 'Zero remaining levels.' },
    { name: '+ is one level only', kind: 'failure', input: { subscriptions: subs, topic: 'sensors/floor2/room1/temp' }, expected: ['c2'], why: 'c1 expected to see this nested sensor but "+" does not span two levels.' },
  ],
  invalid: [{ name: '# in the middle', input: { subscriptions: [{ client: 'x', filter: 'sensors/#/temp' }], topic: 'sensors/a/temp' }, error: 'Invalid filter', why: 'Not allowed.' }],
  failureScenarios: ['Topic hierarchy changes (extra level) silently stop + subscriptions (the failure case).', 'A broad "#" subscription floods a slow client.'],
  alternatives: [
    { name: 'Content-based routing', tradeoff: 'Filters on message fields; costlier.' },
    { name: 'Exact topics only', tradeoff: 'Fast; subscribers must know every topic.' },
  ],
  complexity: { time: 'O(subscriptions × levels)', space: 'O(levels)', note: '' },
  mistakes: ['Letting + match several levels.', 'Forgetting that a/# matches a.', 'Allowing wildcards in published topics.'],
  hints: ['Compare level by level.', 'What does each wildcard accept?', 'What about leftover levels?'],
  practice: ['Build a trie of filters and match by walking it.', 'Exclude topics starting with "$" from wildcard matches.'],
  assessment: [
    { competency: 'predictive', prompt: 'Filter "a/+/c", topic "a/b/c". Match?', options: ['yes', 'no'], answer: 0, why: '+ matches b.' },
    { competency: 'conceptual', prompt: 'Why must # be the last level?', answer: 'It matches all remaining levels, so anything after it could never be checked unambiguously.', why: 'Grammar.' },
  ],
};
