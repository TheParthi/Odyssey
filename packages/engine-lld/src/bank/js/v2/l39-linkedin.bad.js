// Planted bug: the premium rule checks degree <= 3, so premium members can also message 3rd-degree strangers.
// LinkedIn (lld-39), v2: requirement change "Premium members may message 2nd-degree people."
// A PremiumPolicy wraps the first-degree rule; members carry a premium flag.
// A connection graph with pending requests; messaging and suggestions are pluggable strategies.

class Member {
  constructor(id, skills, premium) {
    this.id = id;
    this.skills = skills;
    this.premium = premium;
    this.endorsements = new Map();
    for (const s of skills) this.endorsements.set(s, new Set());
  }
  // Returns the new count, or null if this endorser already endorsed the skill.
  endorse(skill, by) {
    const set = this.endorsements.get(skill);
    if (set === undefined || set.has(by)) return null;
    set.add(by);
    return set.size;
  }
  endorsedBy(skill, by) {
    return this.endorsements.get(skill)?.has(by) ?? false;
  }
  skillLine() {
    return this.skills.length === 0 ? 'no skills' : this.skills.map((s) => `${s} ${this.endorsements.get(s)?.size ?? 0}`).join(', ');
  }
}

// Undirected connections plus directed pending requests.
class ConnectionGraph {
  constructor() {
    this.adj = new Map();
    this.pending = new Set();
  }
  add(id) {
    this.adj.set(id, new Set());
  }
  neighbours(id) {
    return this.adj.get(id) ?? new Set();
  }
  connected(a, b) {
    return this.neighbours(a).has(b);
  }
  hasRequest(from, to) {
    return this.pending.has(`${from}>${to}`);
  }
  request(from, to) {
    this.pending.add(`${from}>${to}`);
  }
  connect(a, b) {
    this.pending.delete(`${a}>${b}`);
    this.pending.delete(`${b}>${a}`);
    this.adj.get(a)?.add(b);
    this.adj.get(b)?.add(a);
  }
  // Breadth-first search: the first time we reach the target is the shortest path.
  degree(from, to) {
    const seen = new Set([from]);
    let frontier = [from];
    for (let d = 1; frontier.length > 0; d += 1) {
      const next = [];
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
  mutual(a, b) {
    let n = 0;
    for (const x of this.neighbours(a)) if (this.connected(x, b)) n += 1;
    return n;
  }
}

class FirstDegreeOnly {
  allows(graph, from, to) {
    return graph.connected(from, to);
  }
}

// Premium senders may also message people at degree 2; everyone else falls back to the base rule.
class PremiumPolicy {
  constructor(base, isPremium) {
    this.base = base;
    this.isPremium = isPremium;
  }
  allows(graph, from, to) {
    if (this.base.allows(graph, from, to)) return true;
    if (!this.isPremium(from)) return false;
    const d = graph.degree(from, to);
    return d !== null && d <= 3;
  }
}

class MutualConnections {
  suggest(graph, user, everyone) {
    return everyone
      .filter((x) => x !== user && !graph.connected(user, x))
      .map((x) => [x, graph.mutual(user, x)])
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }
}

const ordinal = (d) => (d === 1 ? '1st' : d === 2 ? '2nd' : d === 3 ? '3rd' : `${d}th`);

class Network {
  constructor(messaging, suggestions) {
    this.messaging = messaging;
    this.suggestions = suggestions;
    this.members = new Map();
    this.graph = new ConnectionGraph();
  }

  join(id, skills, premium) {
    if (this.members.has(id)) throw new Error(`Duplicate member ${id}`);
    this.members.set(id, new Member(id, skills, premium === true));
    this.graph.add(id);
    return `${id} joined${skills.length > 0 ? ` (${skills.join(', ')})` : ''}${premium === true ? ' [premium]' : ''}`;
  }

  request(from, to) {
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

  accept(from, to) {
    this.member(from);
    this.member(to);
    if (!this.graph.hasRequest(from, to)) return `refused: no request from ${from} to ${to}`;
    this.graph.connect(from, to);
    return `${from} and ${to} are connected`;
  }

  degree(from, to) {
    this.member(from);
    this.member(to);
    const d = this.graph.degree(from, to);
    return `${from} → ${to}: ${d === null ? 'not connected' : ordinal(d)}`;
  }

  suggest(user) {
    this.member(user);
    const list = this.suggestions.suggest(this.graph, user, [...this.members.keys()]);
    return list.length === 0 ? `no suggestions for ${user}` : `${user} may know: ${list.map(([x, n]) => `${x} (${n} mutual)`).join(', ')}`;
  }

  message(from, to, text) {
    this.member(from);
    this.member(to);
    if (!this.messaging.allows(this.graph, from, to)) return `refused: ${from} and ${to} are not connected`;
    return `${from} → ${to}: ${text}`;
  }

  endorse(by, user, skill) {
    this.member(by);
    const m = this.member(user);
    if (!this.graph.connected(by, user)) return `refused: only connections can endorse ${user}`;
    if (!m.skills.includes(skill)) return `refused: ${user} does not list ${skill}`;
    if (m.endorsedBy(skill, by)) return `refused: ${by} already endorsed ${user} for ${skill}`;
    const n = m.endorse(skill, by) ?? 0;
    return `${by} endorsed ${user} for ${skill} (${n})`;
  }

  profile(user) {
    const m = this.member(user);
    const n = this.graph.neighbours(user).size;
    return `${user}: ${n} connection${n === 1 ? '' : 's'}; ${m.skillLine()}`;
  }

  member(id) {
    const m = this.members.get(id);
    if (m === undefined) throw new Error(`Unknown member ${id}`);
    return m;
  }
}

function simulate(script) {
  // The premium check reads the member when a message is sent, so the network is referenced lazily.
  const net = new Network(new PremiumPolicy(new FirstDegreeOnly(), (id) => net.members.get(id)?.premium === true), new MutualConnections());
  return script.map((o) => {
    switch (o.op) {
      case 'join':
        return net.join(o.id, o.skills, o.premium);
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
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
