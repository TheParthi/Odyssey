// Planted bug: the WhatsApp channel was copied from the SMS channel and still cuts the text to 24 characters.
// Multi-channel Notification Platform (lld-27), v2: requirement change "WhatsApp channel."
// A WhatsAppChannel is registered in the registry; users list it in their order. Nothing else changes.

const DAY = 1440;

const clock = (at) => {
  const m = at % DAY;
  return `day ${Math.floor(at / DAY)} ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

class EmailChannel {
  constructor() {
    this.name = 'email';
  }
  render(text) {
    return text;
  }
}

class SmsChannel {
  constructor() {
    this.name = 'sms';
  }
  render(text) {
    return text.length > 24 ? `${text.slice(0, 24)}…` : text;
  }
}

class PushChannel {
  constructor() {
    this.name = 'push';
  }
  render(text) {
    return `[app] ${text}`;
  }
}

class WhatsAppChannel {
  constructor() {
    this.name = 'whatsapp';
  }
  render(text) {
    return `WA: ${text.length > 24 ? `${text.slice(0, 24)}…` : text}`;
  }
}

class ChannelRegistry {
  constructor() {
    this.channels = new Map([new EmailChannel(), new SmsChannel(), new PushChannel(), new WhatsAppChannel()].map((c) => [c.name, c]));
    this.down = new Set();
  }
  get(name) {
    const c = this.channels.get(name);
    if (c === undefined) throw new Error(`Unknown channel ${name}`);
    return c;
  }
  setDown(name, down) {
    this.get(name);
    if (down) this.down.add(name);
    else this.down.delete(name);
  }
  reachable(names) {
    return names.filter((n) => !this.down.has(n)).map((n) => this.get(n));
  }
}

class Template {
  constructor(event, category, text) {
    this.event = event;
    this.category = category;
    this.text = text;
  }
  render(data) {
    return this.text.replace(/\{(\w+)\}/g, (_m, key) => {
      const v = data[key];
      if (v === undefined) throw new Error(`Missing value for {${key}} in ${this.event}`);
      return v;
    });
  }
}

class UserProfile {
  constructor(id, channels, quiet, optOut) {
    this.id = id;
    this.channels = channels;
    this.quiet = quiet;
    this.optOut = optOut;
  }
  /** Quiet hours may wrap midnight, e.g. 22 → 7. */
  isQuiet(at) {
    if (this.quiet === null) return false;
    const m = at % DAY;
    const [from, to] = [this.quiet[0] * 60, this.quiet[1] * 60];
    return from > to ? m >= from || m < to : m >= from && m < to;
  }
  quietEnds(at) {
    const end = Math.floor(at / DAY) * DAY + (this.quiet?.[1] ?? 0) * 60;
    return end > at ? end : end + DAY;
  }
}

class Notification {
  constructor(id, user, category, text, at) {
    this.id = id;
    this.user = user;
    this.category = category;
    this.text = text;
    this.at = at;
  }
  day() {
    return Math.floor(this.at / DAY);
  }
}

class OptOutRule {
  check(n) {
    return n.user.optOut.has(n.category) ? { drop: `${n.user.id} opted out of ${n.category}` } : null;
  }
  accepted() {
    // Stateless.
  }
}

class MarketingCapRule {
  constructor(perDay) {
    this.counts = new Map();
    this.perDay = perDay;
  }
  key(n) {
    return `${n.user.id}|${n.day()}`;
  }
  check(n) {
    if (n.category !== 'marketing') return null;
    return (this.counts.get(this.key(n)) ?? 0) >= this.perDay ? { drop: `marketing cap ${this.perDay} per day reached` } : null;
  }
  accepted(n) {
    if (n.category === 'marketing') this.counts.set(this.key(n), (this.counts.get(this.key(n)) ?? 0) + 1);
  }
}

class QuietHoursRule {
  check(n) {
    // Security messages (login codes, fraud alerts) are never held back.
    if (n.category === 'security' || !n.user.isQuiet(n.at)) return null;
    return { deferUntil: n.user.quietEnds(n.at) };
  }
  accepted() {
    // Stateless.
  }
}

class FirstReachable {
  route(user, registry) {
    return registry.reachable(user.channels).slice(0, 1);
  }
}

class AllReachable {
  route(user, registry) {
    return registry.reachable(user.channels);
  }
}

class NotificationService {
  constructor(registry, rules, routing) {
    this.templates = new Map();
    this.users = new Map();
    this.seen = new Map();
    this.deferred = [];
    this.count = 0;
    this.registry = registry;
    this.rules = rules;
    this.routing = routing;
  }
  addTemplate(tpl) {
    this.templates.set(tpl.event, tpl);
    return `template ${tpl.event} (${tpl.category})`;
  }
  addUser(u) {
    if (u.optOut.has('security')) throw new Error('Security messages cannot be opted out');
    for (const c of u.channels) this.registry.get(c);
    this.users.set(u.id, u);
    const quiet = u.quiet === null ? 'no quiet hours' : `quiet ${String(u.quiet[0]).padStart(2, '0')}:00–${String(u.quiet[1]).padStart(2, '0')}:00`;
    const out = u.optOut.size === 0 ? '' : `; opted out of ${[...u.optOut].join(', ')}`;
    return `${u.id}: ${u.channels.join(' > ')}; ${quiet}${out}`;
  }
  send(key, userId, event, data, at) {
    const user = this.users.get(userId);
    if (user === undefined) throw new Error(`Unknown user ${userId}`);
    const tpl = this.templates.get(event);
    if (tpl === undefined) throw new Error(`Unknown template ${event}`);
    const text = tpl.render(data);
    const earlier = this.seen.get(key);
    if (earlier !== undefined && at - earlier.at <= 60) return `duplicate of ${earlier.id} (ignored)`;
    this.count += 1;
    const n = new Notification(`N${this.count}`, user, tpl.category, text, at);
    this.seen.set(key, { id: n.id, at });
    for (const rule of this.rules) {
      const v = rule.check(n);
      if (v === null) continue;
      if ('drop' in v) return `${n.id} dropped: ${v.drop}`;
      for (const r of this.rules) r.accepted(n);
      this.deferred.push({ n, until: v.deferUntil });
      return `${n.id} deferred to ${clock(v.deferUntil)}`;
    }
    for (const r of this.rules) r.accepted(n);
    return this.deliver(n);
  }
  tick(at) {
    const due = this.deferred.filter((d) => d.until <= at).sort((a, b) => a.until - b.until || Number(a.n.id.slice(1)) - Number(b.n.id.slice(1)));
    for (const d of due) this.deferred.splice(this.deferred.indexOf(d), 1);
    return due.length === 0 ? 'nothing due' : due.map((d) => this.deliver(d.n)).join(' | ');
  }
  deliver(n) {
    const channels = this.routing[n.category].route(n.user, this.registry);
    const first = channels[0];
    if (first === undefined) return `${n.id} failed: no channel reachable`;
    return `${n.id} sent via ${channels.map((c) => c.name).join(', ')} — ${first.render(n.text)}`;
  }
}

function simulate(ops) {
  const all = new AllReachable();
  const first = new FirstReachable();
  const svc = new NotificationService(new ChannelRegistry(), [new OptOutRule(), new MarketingCapRule(2), new QuietHoursRule()], { security: all, transactional: first, marketing: first });
  return ops.map((o) => {
    switch (o.op) {
      case 'template': return svc.addTemplate(new Template(o.event, o.category, o.text));
      case 'user': return svc.addUser(new UserProfile(o.id, o.channels, o.quiet, new Set(o.optOut)));
      case 'outage':
        svc.registry.setDown(o.channel, o.down);
        return `${o.channel} ${o.down ? 'down' : 'up'}`;
      case 'send': return svc.send(o.key, o.user, o.event, o.data, o.at);
      case 'tick': return svc.tick(o.at);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
