import { lldCredit, t, type LldProblem } from '../types.js';

export type NetOp =
  | { readonly op: 'join'; readonly id: string; readonly skills: ReadonlyArray<string> }
  | { readonly op: 'request'; readonly from: string; readonly to: string }
  | { readonly op: 'accept'; readonly from: string; readonly to: string }
  | { readonly op: 'degree'; readonly from: string; readonly to: string }
  | { readonly op: 'suggest'; readonly user: string }
  | { readonly op: 'message'; readonly from: string; readonly to: string; readonly text: string }
  | { readonly op: 'endorse'; readonly by: string; readonly user: string; readonly skill: string }
  | { readonly op: 'profile'; readonly user: string };

class Member {
  private readonly endorsements = new Map<string, Set<string>>();
  constructor(readonly id: string, readonly skills: ReadonlyArray<string>) {
    for (const s of skills) this.endorsements.set(s, new Set());
  }
  /** Returns the new count, or null if this endorser already endorsed the skill. */
  endorse(skill: string, by: string): number | null {
    const set = this.endorsements.get(skill);
    if (set === undefined || set.has(by)) return null;
    set.add(by);
    return set.size;
  }
  endorsedBy(skill: string, by: string): boolean {
    return this.endorsements.get(skill)?.has(by) ?? false;
  }
  skillLine(): string {
    return this.skills.length === 0 ? 'no skills' : this.skills.map((s) => `${s} ${String(this.endorsements.get(s)?.size ?? 0)}`).join(', ');
  }
}

/** Undirected connections plus directed pending requests. */
class ConnectionGraph {
  private readonly adj = new Map<string, Set<string>>();
  private readonly pending = new Set<string>();
  add(id: string): void {
    this.adj.set(id, new Set());
  }
  neighbours(id: string): ReadonlySet<string> {
    return this.adj.get(id) ?? new Set();
  }
  connected(a: string, b: string): boolean {
    return this.neighbours(a).has(b);
  }
  hasRequest(from: string, to: string): boolean {
    return this.pending.has(`${from}>${to}`);
  }
  request(from: string, to: string): void {
    this.pending.add(`${from}>${to}`);
  }
  connect(a: string, b: string): void {
    this.pending.delete(`${a}>${b}`);
    this.pending.delete(`${b}>${a}`);
    this.adj.get(a)?.add(b);
    this.adj.get(b)?.add(a);
  }
  /** Breadth-first search: the first time we reach the target is the shortest path. */
  degree(from: string, to: string): number | null {
    const seen = new Set([from]);
    let frontier = [from];
    for (let d = 1; frontier.length > 0; d += 1) {
      const next: string[] = [];
      for (const u of frontier) {
        for (const v of this.neighbours(u)) {
          if (v === to) return d;
          if (!seen.has(v)) {
            seen.add(v);
            next.push(v);
          }
        }
      }
      frontier = next;
    }
    return null;
  }
  mutual(a: string, b: string): number {
    let n = 0;
    for (const x of this.neighbours(a)) if (this.connected(x, b)) n += 1;
    return n;
  }
}

/** Who may message whom. */
interface MessagingPolicy {
  allows(graph: ConnectionGraph, from: string, to: string): boolean;
}

class FirstDegreeOnly implements MessagingPolicy {
  allows(graph: ConnectionGraph, from: string, to: string): boolean {
    return graph.connected(from, to);
  }
}

/** Ranks people a member may know. */
interface SuggestionStrategy {
  suggest(graph: ConnectionGraph, user: string, everyone: ReadonlyArray<string>): ReadonlyArray<readonly [string, number]>;
}

class MutualConnections implements SuggestionStrategy {
  suggest(graph: ConnectionGraph, user: string, everyone: ReadonlyArray<string>): ReadonlyArray<readonly [string, number]> {
    return everyone
      .filter((x) => x !== user && !graph.connected(user, x))
      .map((x) => [x, graph.mutual(user, x)] as const)
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }
}

const ordinal = (d: number): string => (d === 1 ? '1st' : d === 2 ? '2nd' : d === 3 ? '3rd' : `${String(d)}th`);

class Network {
  private readonly members = new Map<string, Member>();
  private readonly graph = new ConnectionGraph();
  constructor(private readonly messaging: MessagingPolicy, private readonly suggestions: SuggestionStrategy) {}

  join(id: string, skills: ReadonlyArray<string>): string {
    if (this.members.has(id)) throw new Error(`Duplicate member ${id}`);
    this.members.set(id, new Member(id, skills));
    this.graph.add(id);
    return `${id} joined${skills.length > 0 ? ` (${skills.join(', ')})` : ''}`;
  }

  request(from: string, to: string): string {
    this.member(from);
    this.member(to);
    if (from === to) return 'refused: cannot connect to yourself';
    if (this.graph.connected(from, to)) return `refused: ${from} and ${to} are already connected`;
    if (this.graph.hasRequest(from, to)) return `refused: request to ${to} already pending`;
    // Two people who ask each other are simply connected.
    if (this.graph.hasRequest(to, from)) {
      this.graph.connect(from, to);
      return `${from} and ${to} are connected (mutual requests)`;
    }
    this.graph.request(from, to);
    return `${from} → ${to}: request sent`;
  }

  accept(from: string, to: string): string {
    this.member(from);
    this.member(to);
    if (!this.graph.hasRequest(from, to)) return `refused: no request from ${from} to ${to}`;
    this.graph.connect(from, to);
    return `${from} and ${to} are connected`;
  }

  degree(from: string, to: string): string {
    this.member(from);
    this.member(to);
    const d = this.graph.degree(from, to);
    return `${from} → ${to}: ${d === null ? 'not connected' : ordinal(d)}`;
  }

  suggest(user: string): string {
    this.member(user);
    const list = this.suggestions.suggest(this.graph, user, [...this.members.keys()]);
    return list.length === 0 ? `no suggestions for ${user}` : `${user} may know: ${list.map(([x, n]) => `${x} (${String(n)} mutual)`).join(', ')}`;
  }

  message(from: string, to: string, text: string): string {
    this.member(from);
    this.member(to);
    if (!this.messaging.allows(this.graph, from, to)) return `refused: ${from} and ${to} are not connected`;
    return `${from} → ${to}: ${text}`;
  }

  endorse(by: string, user: string, skill: string): string {
    this.member(by);
    const m = this.member(user);
    if (!this.graph.connected(by, user)) return `refused: only connections can endorse ${user}`;
    if (!m.skills.includes(skill)) return `refused: ${user} does not list ${skill}`;
    if (m.endorsedBy(skill, by)) return `refused: ${by} already endorsed ${user} for ${skill}`;
    const n = m.endorse(skill, by) ?? 0;
    return `${by} endorsed ${user} for ${skill} (${String(n)})`;
  }

  profile(user: string): string {
    const m = this.member(user);
    const n = this.graph.neighbours(user).size;
    return `${user}: ${String(n)} connection${n === 1 ? '' : 's'}; ${m.skillLine()}`;
  }

  private member(id: string): Member {
    const m = this.members.get(id);
    if (m === undefined) throw new Error(`Unknown member ${id}`);
    return m;
  }
}

function simulate(ops: ReadonlyArray<NetOp>): string[] {
  const net = new Network(new FirstDegreeOnly(), new MutualConnections());
  return ops.map((o) => {
    switch (o.op) {
      case 'join':
        return net.join(o.id, o.skills);
      case 'request':
        return net.request(o.from, o.to);
      case 'accept':
        return net.accept(o.from, o.to);
      case 'degree':
        return net.degree(o.from, o.to);
      case 'suggest':
        return net.suggest(o.user);
      case 'message':
        return net.message(o.from, o.to, o.text);
      case 'endorse':
        return net.endorse(o.by, o.user, o.skill);
      case 'profile':
        return net.profile(o.user);
    }
  });
}

const source = { number: 39, title: 'LinkedIn', level: 'Medium', origin: 'added-from-public-list' } as const;
const join = (id: string, skills: string[] = []): NetOp => ({ op: 'join', id, skills });
const req = (from: string, to: string): NetOp => ({ op: 'request', from, to });
const acc = (from: string, to: string): NetOp => ({ op: 'accept', from, to });
const link = (a: string, b: string): NetOp[] => [req(a, b), acc(a, b)];
const linked = (a: string, b: string): string[] => [`${a} → ${b}: request sent`, `${a} and ${b} are connected`];

export const l39: LldProblem<ReadonlyArray<NetOp>, string[]> = {
  id: 'lld-39',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — LinkedIn', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/linkedin.md' },
    { label: 'grokking-the-object-oriented-design-interview — design LinkedIn', url: 'https://github.com/tssovi/grokking-the-object-oriented-design-interview/blob/master/object-oriented-design-case-studies/design-linkedin.md' },
  ]),
  statement:
    'Design the connection core of a professional network: members list skills, send and accept connection requests (two crossing requests connect at once), see how far away someone is (1st, 2nd, 3rd degree), get “people you may know” ranked by mutual connections, message only their connections, and endorse a connection’s listed skills once each.',
  functional: ['Join with skills.', 'Request, accept, and auto-connect on crossing requests.', 'Degree of connection by shortest path.', 'Suggestions ranked by mutual connections.', 'Messaging limited to connections.', 'One endorsement per endorser per skill; profiles show counts.'],
  nonFunctional: ['Degree queries use BFS (shortest path).', 'Messaging and suggestion rules are replaceable.', 'Deterministic ordering of suggestions.'],
  clarifying: [
    { question: 'Who accepts?', assumption: 'accept(from, to) means “to” accepts the request “from” sent.' },
    { question: 'Are suggestions limited to the 2nd degree?', assumption: 'Anyone not connected with at least one mutual connection — which is exactly the 2nd degree.' },
    { question: 'Can people endorse skills not on the profile?', assumption: 'No.' },
  ],
  entities: [
    { name: 'Network', responsibility: 'Facade: members, requests, degrees, suggestions, messages, endorsements.' },
    { name: 'Member', responsibility: 'Profile skills and endorsements.' },
    { name: 'ConnectionGraph', responsibility: 'Connections, pending requests, BFS degree, mutual count.' },
    { name: 'MessagingPolicy', responsibility: 'Who may message whom.' },
    { name: 'FirstDegreeOnly', responsibility: 'Connections only.' },
    { name: 'SuggestionStrategy', responsibility: 'Ranks people to suggest.' },
    { name: 'MutualConnections', responsibility: 'By number of mutual connections.' },
  ],
  relationships: [
    { from: 'Network', to: 'Member', kind: 'composition', multiplicity: '1 → 0..*', why: 'All members.' },
    { from: 'Network', to: 'ConnectionGraph', kind: 'composition', multiplicity: '1 → 1', why: 'Who is connected to whom.' },
    { from: 'Network', to: 'MessagingPolicy', kind: 'association', multiplicity: '1 → 1', why: 'Message permission.' },
    { from: 'Network', to: 'SuggestionStrategy', kind: 'association', multiplicity: '1 → 1', why: 'People you may know.' },
    { from: 'FirstDegreeOnly', to: 'MessagingPolicy', kind: 'realization', multiplicity: '', why: 'One messaging rule.' },
    { from: 'MutualConnections', to: 'SuggestionStrategy', kind: 'realization', multiplicity: '', why: 'One suggestion rule.' },
    { from: 'MessagingPolicy', to: 'ConnectionGraph', kind: 'dependency', multiplicity: '', why: 'Reads connections to decide.' },
  ],
  model: {
    types: [
      t('net', 'Network', 'class', ['join:network', 'request:network', 'accept:network', 'degree:network', 'suggest:network', 'message:network', 'endorse:network', 'profile:network'], [['members', 'mem'], ['graph', 'graph'], ['messaging', 'msg'], ['suggestions', 'sug']]),
      t('mem', 'Member', 'class', ['endorse:profile', 'endorsedBy:profile', 'skillLine:profile']),
      t('graph', 'ConnectionGraph', 'class', ['connect:graph', 'request:graph', 'degree:graph', 'mutual:graph', 'connected:graph']),
      t('msg', 'MessagingPolicy', 'interface', ['allows:policy']),
      t('first', 'FirstDegreeOnly', 'class', ['allows:policy'], [], ['msg']),
      t('sug', 'SuggestionStrategy', 'interface', ['suggest:ranking']),
      t('mut', 'MutualConnections', 'class', ['suggest:ranking'], [], ['sug']),
    ],
  },
  patterns: [
    { name: 'Graph with BFS', where: 'ConnectionGraph.degree', why: 'Degrees are shortest-path lengths in an unweighted graph.' },
    { name: 'Strategy', where: 'MessagingPolicy and SuggestionStrategy', why: 'Premium messaging or different ranking models plug in without changing the network.' },
    { name: 'Facade', where: 'Network', why: 'One entry point validates members and rules.' },
  ],
  simulate,
  code: [
    { src: '/** Breadth-first search: the first time we reach the target is the shortest path. */', what: 'Degree by BFS.', why: 'DFS could find a longer path first.', how: 'Level by level from the source.' },
    { src: 'if (v === to) return d;', what: 'Stop at the first hit.', why: 'In BFS the first hit is the shortest distance.', how: 'd is the current level.' },
    { src: 'for (const x of this.neighbours(a)) if (this.connected(x, b)) n += 1;', what: 'Mutual connection count.', why: 'The main signal for suggestions.', how: 'Intersect neighbour sets.' },
    { src: '.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));', what: 'Most mutuals first.', why: 'Deterministic ranking.', how: 'Ties by id.' },
    { src: '// Two people who ask each other are simply connected.', what: 'Crossing requests.', why: 'Both clearly want it; leaving two pending requests is confusing.', how: 'Connect and clear both.' },
  ],
  sample: [join('ana'), join('bo'), ...link('ana', 'bo'), { op: 'degree', from: 'ana', to: 'bo' }],
  cases: [
    {
      name: 'degrees, suggestion, endorsement',
      kind: 'example',
      input: [join('ana', ['sql', 'java']), join('bo', ['go']), join('cy', ['sql']), join('dev'), ...link('ana', 'bo'), ...link('bo', 'cy'), ...link('cy', 'dev'), { op: 'degree', from: 'ana', to: 'dev' }, { op: 'degree', from: 'ana', to: 'cy' }, { op: 'suggest', user: 'ana' }, { op: 'endorse', by: 'bo', user: 'ana', skill: 'sql' }, { op: 'profile', user: 'ana' }],
      expected: [
        'ana joined (sql, java)',
        'bo joined (go)',
        'cy joined (sql)',
        'dev joined',
        ...linked('ana', 'bo'),
        ...linked('bo', 'cy'),
        ...linked('cy', 'dev'),
        'ana → dev: 3rd',
        'ana → cy: 2nd',
        'ana may know: cy (1 mutual)',
        'bo endorsed ana for sql (1)',
        'ana: 1 connection; sql 1, java 0',
      ],
      why: 'ana–bo–cy–dev is a chain; dev has no mutual connection with ana, so only cy is suggested.',
    },
    {
      name: 'ranking by mutuals, crossing requests, messaging',
      kind: 'edge',
      input: [join('ana'), join('bo'), join('cy'), join('dev'), join('eve'), ...link('ana', 'bo'), ...link('ana', 'cy'), ...link('bo', 'dev'), ...link('cy', 'dev'), ...link('bo', 'eve'), { op: 'suggest', user: 'ana' }, req('dev', 'ana'), req('ana', 'dev'), { op: 'message', from: 'ana', to: 'dev', text: 'hi' }, { op: 'suggest', user: 'ana' }, { op: 'degree', from: 'ana', to: 'eve' }],
      expected: [
        'ana joined',
        'bo joined',
        'cy joined',
        'dev joined',
        'eve joined',
        ...linked('ana', 'bo'),
        ...linked('ana', 'cy'),
        ...linked('bo', 'dev'),
        ...linked('cy', 'dev'),
        ...linked('bo', 'eve'),
        'ana may know: dev (2 mutual), eve (1 mutual)',
        'dev → ana: request sent',
        'ana and dev are connected (mutual requests)',
        'ana → dev: hi',
        'ana may know: eve (1 mutual)',
        'ana → eve: 2nd',
      ],
      why: 'dev shares bo and cy with ana; the crossing request connects them at once.',
    },
    {
      name: 'self, duplicates, wrong direction, permissions',
      kind: 'failure',
      input: [join('ana', ['sql']), join('bo'), join('cy'), req('ana', 'ana'), req('ana', 'bo'), req('ana', 'bo'), acc('bo', 'ana'), { op: 'message', from: 'ana', to: 'bo', text: 'hi' }, acc('ana', 'bo'), req('bo', 'ana'), { op: 'endorse', by: 'cy', user: 'ana', skill: 'sql' }, { op: 'endorse', by: 'bo', user: 'ana', skill: 'java' }, { op: 'endorse', by: 'bo', user: 'ana', skill: 'sql' }, { op: 'endorse', by: 'bo', user: 'ana', skill: 'sql' }, { op: 'degree', from: 'ana', to: 'cy' }],
      expected: [
        'ana joined (sql)',
        'bo joined',
        'cy joined',
        'refused: cannot connect to yourself',
        'ana → bo: request sent',
        'refused: request to bo already pending',
        'refused: no request from bo to ana',
        'refused: ana and bo are not connected',
        'ana and bo are connected',
        'refused: bo and ana are already connected',
        'refused: only connections can endorse ana',
        'refused: ana does not list java',
        'bo endorsed ana for sql (1)',
        'refused: bo already endorsed ana for sql',
        'ana → cy: not connected',
      ],
      why: 'Every refusal leaves the graph and endorsements unchanged.',
    },
  ],
  invalid: [
    { name: 'unknown member', input: [join('ana'), req('ana', 'zed')], error: 'Unknown member', why: 'Not on the network.' },
    { name: 'duplicate member', input: [join('ana'), join('ana')], error: 'Duplicate member', why: 'Ids are unique.' },
    { name: 'degree with unknown member', input: [{ op: 'degree', from: 'x', to: 'y' }], error: 'Unknown member', why: 'Both must exist.' },
  ],
  edgeCases: ['Degree to yourself (not asked here; 0 by convention).', 'Two equally ranked suggestions (by id).', 'A member with no connections asking for suggestions.', 'Endorsement after disconnection (extension).'],
  extensions: ['Removing connections and withdrawing requests.', 'Job posts and applications.', 'Feed of posts from 1st-degree connections.', 'InMail: paid messages beyond the 1st degree as another policy.'],
  alternatives: [
    { name: 'Precomputed 2nd-degree lists', tradeoff: 'Fast suggestions; expensive to maintain on every new connection.' },
    { name: 'Bidirectional BFS', tradeoff: 'Faster on huge graphs; more code.' },
  ],
  tradeoffs: [
    { decision: 'Degree', chose: 'BFS on demand', gaveUp: 'Constant-time lookups.' },
    { decision: 'Suggestions', chose: 'Mutual count only', gaveUp: 'Signals like shared skills or employers.' },
  ],
  hints: ['What data structure fits “degrees of connection”?', 'How do you count mutual connections between two people?', 'An undirected adjacency map plus a pending-request set; BFS for degree; neighbour intersection for suggestions; policies for messaging and ranking.'],
  rubric: [
    { dimension: 'Graph', weak: 'Lists of friends per object without symmetry.', solid: 'Adjacency map.', strong: 'Symmetric connections and directed pending requests.' },
    { dimension: 'Algorithms', weak: 'DFS for degree.', solid: 'BFS.', strong: 'BFS plus efficient mutual counting.' },
    { dimension: 'Rules', weak: 'None.', solid: 'Some checks.', strong: 'Crossing requests, messaging and endorsement rules with refusals.' },
    { dimension: 'Extensibility', weak: 'Hard-coded.', solid: 'Partly.', strong: 'Policies for messaging and suggestions.' },
  ],
  requirementChanges: [
    { change: 'Premium members may message 2nd-degree people.', impact: 'Messaging rule varies.', response: 'A PremiumPolicy allowing degree ≤ 2 for premium senders.' },
    { change: 'Suggest by shared skills too.', impact: 'New ranking.', response: 'A WeightedSuggestion strategy combining mutuals and shared skills.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'ana–bo, bo–cy, ana–cy. Degree from ana to cy?', options: ['1st', '2nd', '3rd'], answer: 0, why: 'They are directly connected.' },
    { competency: 'conceptual', prompt: 'Why does BFS give the correct degree while DFS might not?', answer: 'BFS explores all people at distance d before any at d+1, so the first time it finds the target is the shortest distance.', why: 'Level order.' },
  ],
};
