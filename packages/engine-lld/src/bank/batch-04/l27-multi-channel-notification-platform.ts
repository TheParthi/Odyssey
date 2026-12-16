import { lldCredit, t, type LldProblem } from '../types.js';

export type Category = 'security' | 'transactional' | 'marketing';

export type NoteOp =
  | { readonly op: 'template'; readonly event: string; readonly category: Category; readonly text: string }
  | { readonly op: 'user'; readonly id: string; readonly channels: ReadonlyArray<string>; readonly quiet: readonly [number, number] | null; readonly optOut: ReadonlyArray<Category> }
  | { readonly op: 'outage'; readonly channel: string; readonly down: boolean }
  | { readonly op: 'send'; readonly key: string; readonly user: string; readonly event: string; readonly data: Readonly<Record<string, string>>; readonly at: number }
  | { readonly op: 'tick'; readonly at: number };

const DAY = 1440;
const clock = (at: number): string => {
  const m = at % DAY;
  return `day ${String(Math.floor(at / DAY))} ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** Each channel formats a message its own way. */
interface Channel {
  readonly name: string;
  render(text: string): string;
}

class EmailChannel implements Channel {
  readonly name = 'email';
  render(text: string): string {
    return text;
  }
}

class SmsChannel implements Channel {
  readonly name = 'sms';
  render(text: string): string {
    return text.length > 24 ? `${text.slice(0, 24)}…` : text;
  }
}

class PushChannel implements Channel {
  readonly name = 'push';
  render(text: string): string {
    return `[app] ${text}`;
  }
}

class ChannelRegistry {
  private readonly channels = new Map<string, Channel>([new EmailChannel(), new SmsChannel(), new PushChannel()].map((c) => [c.name, c]));
  private readonly down = new Set<string>();
  get(name: string): Channel {
    const c = this.channels.get(name);
    if (c === undefined) throw new Error(`Unknown channel ${name}`);
    return c;
  }
  setDown(name: string, down: boolean): void {
    this.get(name);
    if (down) this.down.add(name);
    else this.down.delete(name);
  }
  reachable(names: ReadonlyArray<string>): Channel[] {
    return names.filter((n) => !this.down.has(n)).map((n) => this.get(n));
  }
}

class Template {
  constructor(readonly event: string, readonly category: Category, private readonly text: string) {}
  render(data: Readonly<Record<string, string>>): string {
    return this.text.replace(/\{(\w+)\}/g, (_m, key: string) => {
      const v = data[key];
      if (v === undefined) throw new Error(`Missing value for {${key}} in ${this.event}`);
      return v;
    });
  }
}

class UserProfile {
  constructor(readonly id: string, readonly channels: ReadonlyArray<string>, readonly quiet: readonly [number, number] | null, readonly optOut: ReadonlySet<Category>) {}
  /** Quiet hours may wrap midnight, e.g. 22 → 7. */
  isQuiet(at: number): boolean {
    if (this.quiet === null) return false;
    const m = at % DAY;
    const [from, to] = [this.quiet[0] * 60, this.quiet[1] * 60];
    return from > to ? m >= from || m < to : m >= from && m < to;
  }
  quietEnds(at: number): number {
    const end = Math.floor(at / DAY) * DAY + (this.quiet?.[1] ?? 0) * 60;
    return end > at ? end : end + DAY;
  }
}

class Notification {
  constructor(readonly id: string, readonly user: UserProfile, readonly category: Category, readonly text: string, readonly at: number) {}
  day(): number {
    return Math.floor(this.at / DAY);
  }
}

type Verdict = { readonly drop: string } | { readonly deferUntil: number };

/** One pre-delivery rule. Rules run in order; the first verdict wins. */
interface SendRule {
  check(n: Notification): Verdict | null;
  accepted(n: Notification): void;
}

class OptOutRule implements SendRule {
  check(n: Notification): Verdict | null {
    return n.user.optOut.has(n.category) ? { drop: `${n.user.id} opted out of ${n.category}` } : null;
  }
  accepted(): void {
    // Stateless.
  }
}

class MarketingCapRule implements SendRule {
  private readonly counts = new Map<string, number>();
  constructor(private readonly perDay: number) {}
  private key(n: Notification): string {
    return `${n.user.id}|${String(n.day())}`;
  }
  check(n: Notification): Verdict | null {
    if (n.category !== 'marketing') return null;
    return (this.counts.get(this.key(n)) ?? 0) >= this.perDay ? { drop: `marketing cap ${String(this.perDay)} per day reached` } : null;
  }
  accepted(n: Notification): void {
    if (n.category === 'marketing') this.counts.set(this.key(n), (this.counts.get(this.key(n)) ?? 0) + 1);
  }
}

class QuietHoursRule implements SendRule {
  check(n: Notification): Verdict | null {
    // Security messages (login codes, fraud alerts) are never held back.
    if (n.category === 'security' || !n.user.isQuiet(n.at)) return null;
    return { deferUntil: n.user.quietEnds(n.at) };
  }
  accepted(): void {
    // Stateless.
  }
}

/** Which of a user's channels a message goes to. */
interface RoutingStrategy {
  route(user: UserProfile, registry: ChannelRegistry): Channel[];
}

class FirstReachable implements RoutingStrategy {
  route(user: UserProfile, registry: ChannelRegistry): Channel[] {
    return registry.reachable(user.channels).slice(0, 1);
  }
}

class AllReachable implements RoutingStrategy {
  route(user: UserProfile, registry: ChannelRegistry): Channel[] {
    return registry.reachable(user.channels);
  }
}

class NotificationService {
  private readonly templates = new Map<string, Template>();
  private readonly users = new Map<string, UserProfile>();
  private readonly seen = new Map<string, { id: string; at: number }>();
  private readonly deferred: Array<{ n: Notification; until: number }> = [];
  private count = 0;
  constructor(readonly registry: ChannelRegistry, private readonly rules: ReadonlyArray<SendRule>, private readonly routing: Readonly<Record<Category, RoutingStrategy>>) {}

  addTemplate(tpl: Template): string {
    this.templates.set(tpl.event, tpl);
    return `template ${tpl.event} (${tpl.category})`;
  }

  addUser(u: UserProfile): string {
    if (u.optOut.has('security')) throw new Error('Security messages cannot be opted out');
    for (const c of u.channels) this.registry.get(c);
    this.users.set(u.id, u);
    const quiet = u.quiet === null ? 'no quiet hours' : `quiet ${String(u.quiet[0]).padStart(2, '0')}:00–${String(u.quiet[1]).padStart(2, '0')}:00`;
    const out = u.optOut.size === 0 ? '' : `; opted out of ${[...u.optOut].join(', ')}`;
    return `${u.id}: ${u.channels.join(' > ')}; ${quiet}${out}`;
  }

  send(key: string, userId: string, event: string, data: Readonly<Record<string, string>>, at: number): string {
    const user = this.users.get(userId);
    if (user === undefined) throw new Error(`Unknown user ${userId}`);
    const tpl = this.templates.get(event);
    if (tpl === undefined) throw new Error(`Unknown template ${event}`);
    const text = tpl.render(data);
    const earlier = this.seen.get(key);
    if (earlier !== undefined && at - earlier.at <= 60) return `duplicate of ${earlier.id} (ignored)`;
    this.count += 1;
    const n = new Notification(`N${String(this.count)}`, user, tpl.category, text, at);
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

  tick(at: number): string {
    const due = this.deferred.filter((d) => d.until <= at).sort((a, b) => a.until - b.until || Number(a.n.id.slice(1)) - Number(b.n.id.slice(1)));
    for (const d of due) this.deferred.splice(this.deferred.indexOf(d), 1);
    return due.length === 0 ? 'nothing due' : due.map((d) => this.deliver(d.n)).join(' | ');
  }

  private deliver(n: Notification): string {
    const channels = this.routing[n.category].route(n.user, this.registry);
    const first = channels[0];
    if (first === undefined) return `${n.id} failed: no channel reachable`;
    return `${n.id} sent via ${channels.map((c) => c.name).join(', ')} — ${first.render(n.text)}`;
  }
}

function simulate(ops: ReadonlyArray<NoteOp>): string[] {
  const all = new AllReachable();
  const first = new FirstReachable();
  const svc = new NotificationService(new ChannelRegistry(), [new OptOutRule(), new MarketingCapRule(2), new QuietHoursRule()], { security: all, transactional: first, marketing: first });
  return ops.map((o) => {
    switch (o.op) {
      case 'template':
        return svc.addTemplate(new Template(o.event, o.category, o.text));
      case 'user':
        return svc.addUser(new UserProfile(o.id, o.channels, o.quiet, new Set(o.optOut)));
      case 'outage':
        svc.registry.setDown(o.channel, o.down);
        return `${o.channel} ${o.down ? 'down' : 'up'}`;
      case 'send':
        return svc.send(o.key, o.user, o.event, o.data, o.at);
      case 'tick':
        return svc.tick(o.at);
    }
  });
}

const source = { number: 27, title: 'Multi-channel Notification Platform', level: 'Advanced', origin: 'owner-brief' } as const;
const shipped: NoteOp = { op: 'template', event: 'shipped', category: 'transactional', text: 'Hi {name}, order {order} has shipped' };
const otp: NoteOp = { op: 'template', event: 'otp', category: 'security', text: 'Your code is {code}' };
const sale: NoteOp = { op: 'template', event: 'sale', category: 'marketing', text: '{name}, 20% off today' };
const send = (key: string, user: string, event: string, data: Record<string, string>, at: number): NoteOp => ({ op: 'send', key, user, event, data, at });

export const l27: LldProblem<ReadonlyArray<NoteOp>, string[]> = {
  id: 'lld-27',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD notification routing', url: 'https://www.techinterview.org/post/3233468728/lld-notification-routing/' },
    { label: 'techinterview.org — LLD notification system', url: 'https://www.techinterview.org/post/3233464069/lld-notification-system/' },
  ]),
  statement:
    'Design a notification platform that many product teams send through: messages come from templates in three categories (security, transactional, marketing); each user has ordered channels, quiet hours and opt-outs. The platform deduplicates retries, drops what users opted out of, caps marketing per day, defers non-security messages during quiet hours, routes security messages to every reachable channel and others to the first reachable one, and formats the text for each channel.',
  functional: [
    'Register templates with placeholders and a category.',
    'Register users with ordered channels, quiet hours and opt-outs (never security).',
    'Ignore a repeated idempotency key within 60 minutes.',
    'Apply opt-out, marketing cap (2 per day) and quiet hours, in that order.',
    'Deliver deferred messages when quiet hours end.',
    'Route by category; fall back past channels that are down.',
  ],
  nonFunctional: ['A new rule or channel is one class.', 'Security messages are never delayed or opted out.', 'Deterministic: time is passed in (minutes).'],
  clarifying: [
    { question: 'Does a deferred marketing message count against the daily cap?', assumption: 'Yes — counted when accepted, on the day it was sent.' },
    { question: 'What if all channels are down at delivery?', assumption: 'Reported as failed; retries are an extension.' },
    { question: 'Dedup window?', assumption: '60 minutes from the first use of the key.' },
    { question: 'Which text is shown when sent on several channels?', assumption: 'Each channel renders its own; the log shows the first.' },
  ],
  entities: [
    { name: 'NotificationService', responsibility: 'Facade: templates, users, dedup, rules, routing, deferral.' },
    { name: 'Template', responsibility: 'Placeholder text and category.' },
    { name: 'UserProfile', responsibility: 'Channels, quiet hours, opt-outs.' },
    { name: 'Notification', responsibility: 'One rendered message for one user.' },
    { name: 'SendRule', responsibility: 'Drops or defers a notification, or passes it on.' },
    { name: 'OptOutRule', responsibility: 'Drops opted-out categories.' },
    { name: 'MarketingCapRule', responsibility: 'Drops marketing past the daily cap.' },
    { name: 'QuietHoursRule', responsibility: 'Defers non-security messages to the end of quiet hours.' },
    { name: 'RoutingStrategy', responsibility: 'Chooses channels for a category.' },
    { name: 'FirstReachable', responsibility: 'First channel that is up.' },
    { name: 'AllReachable', responsibility: 'Every channel that is up.' },
    { name: 'Channel', responsibility: 'Formats text for one medium.' },
    { name: 'EmailChannel', responsibility: 'Full text.' },
    { name: 'SmsChannel', responsibility: 'Truncates to 24 characters.' },
    { name: 'PushChannel', responsibility: 'Adds an app prefix.' },
    { name: 'ChannelRegistry', responsibility: 'Knows channels and outages.' },
  ],
  relationships: [
    { from: 'NotificationService', to: 'Template', kind: 'composition', multiplicity: '1 → 0..*', why: 'Templates by event name.' },
    { from: 'NotificationService', to: 'UserProfile', kind: 'composition', multiplicity: '1 → 0..*', why: 'Recipients and their preferences.' },
    { from: 'NotificationService', to: 'SendRule', kind: 'aggregation', multiplicity: '1 → 1..* (ordered)', why: 'The rule pipeline.' },
    { from: 'NotificationService', to: 'RoutingStrategy', kind: 'association', multiplicity: '1 → 1 per category', why: 'Routing differs by category.' },
    { from: 'NotificationService', to: 'ChannelRegistry', kind: 'association', multiplicity: '1 → 1', why: 'Looks up channels and outages.' },
    { from: 'Notification', to: 'UserProfile', kind: 'association', multiplicity: '0..* → 1', why: 'The recipient.' },
    { from: 'ChannelRegistry', to: 'Channel', kind: 'composition', multiplicity: '1 → 3', why: 'The available media.' },
    { from: 'OptOutRule', to: 'SendRule', kind: 'realization', multiplicity: '', why: 'One delivery rule.' },
    { from: 'MarketingCapRule', to: 'SendRule', kind: 'realization', multiplicity: '', why: 'One delivery rule.' },
    { from: 'QuietHoursRule', to: 'SendRule', kind: 'realization', multiplicity: '', why: 'One delivery rule.' },
    { from: 'FirstReachable', to: 'RoutingStrategy', kind: 'realization', multiplicity: '', why: 'One routing rule.' },
    { from: 'AllReachable', to: 'RoutingStrategy', kind: 'realization', multiplicity: '', why: 'One routing rule.' },
    { from: 'EmailChannel', to: 'Channel', kind: 'realization', multiplicity: '', why: 'One delivery medium.' },
    { from: 'SmsChannel', to: 'Channel', kind: 'realization', multiplicity: '', why: 'One delivery medium.' },
    { from: 'PushChannel', to: 'Channel', kind: 'realization', multiplicity: '', why: 'One delivery medium.' },
  ],
  model: {
    types: [
      t('svc', 'NotificationService', 'class', ['addTemplate:setup', 'addUser:setup', 'send:delivery', 'tick:delivery', '-deliver:delivery'], [['templates', 'tpl'], ['users', 'user'], ['rules', 'rule'], ['routing', 'route'], ['registry', 'reg']]),
      t('tpl', 'Template', 'class', ['render:formatting']),
      t('user', 'UserProfile', 'class', ['isQuiet:preferences', 'quietEnds:preferences']),
      t('note', 'Notification', 'class', ['day:message'], [['user', 'user']]),
      t('rule', 'SendRule', 'interface', ['check:policy', 'accepted:policy']),
      t('opt', 'OptOutRule', 'class', ['check:policy', 'accepted:policy'], [], ['rule']),
      t('cap', 'MarketingCapRule', 'class', ['check:policy', 'accepted:policy'], [], ['rule']),
      t('quiet', 'QuietHoursRule', 'class', ['check:policy', 'accepted:policy'], [], ['rule']),
      t('route', 'RoutingStrategy', 'interface', ['route:routing']),
      t('first', 'FirstReachable', 'class', ['route:routing'], [], ['route']),
      t('all', 'AllReachable', 'class', ['route:routing'], [], ['route']),
      t('ch', 'Channel', 'interface', ['render:formatting']),
      t('email', 'EmailChannel', 'class', ['render:formatting'], [], ['ch']),
      t('sms', 'SmsChannel', 'class', ['render:formatting'], [], ['ch']),
      t('push', 'PushChannel', 'class', ['render:formatting'], [], ['ch']),
      t('reg', 'ChannelRegistry', 'class', ['get:channels', 'setDown:channels', 'reachable:channels'], [['channels', 'ch']]),
    ],
  },
  patterns: [
    { name: 'Chain of Responsibility', where: 'SendRule pipeline', why: 'Policies (opt-out, caps, quiet hours, later fatigue limits) are added and reordered without touching delivery.' },
    { name: 'Strategy', where: 'RoutingStrategy per category', why: 'Security fans out to every channel; ordinary messages need only one.' },
    { name: 'Template', where: 'Template.render with placeholders', why: 'Product teams send an event and data; wording stays in one place.' },
    { name: 'Polymorphic channels', where: 'Channel.render', why: 'Each medium has its own limits (SMS length, push prefix).' },
  ],
  simulate,
  code: [
    { src: 'return text.length > 24 ? `${text.slice(0, 24)}…` : text;', what: 'SMS length limit.', why: 'Each medium has its own constraints.', how: 'Applied at delivery, not in the template.' },
    { src: 'return from > to ? m >= from || m < to : m >= from && m < to;', what: 'Quiet hours that may wrap midnight.', why: '22:00–07:00 is the common case.', how: 'Minutes within the day.' },
    { src: '// Security messages (login codes, fraud alerts) are never held back.', what: 'Category beats preference.', why: 'A login code that arrives at 07:00 is useless.', how: 'The rule returns no verdict for security.' },
    { src: 'if (earlier !== undefined && at - earlier.at <= 60) return `duplicate of ${earlier.id} (ignored)`;', what: 'Deduplication by key.', why: 'Callers retry; users must not get the same message twice.', how: 'After the window the key may be reused.' },
    { src: 'for (const r of this.rules) r.accepted(n);', what: 'Rules learn about accepted messages.', why: 'The cap must count deferred messages too.', how: 'Called once a message is sent or deferred.' },
    { src: 'if (first === undefined) return `${n.id} failed: no channel reachable`;', what: 'All channels down.', why: 'Failure is visible, not silent.', how: 'Retry is an extension.' },
  ],
  sample: [shipped, { op: 'user', id: 'ana', channels: ['email'], quiet: null, optOut: [] }, send('k1', 'ana', 'shipped', { name: 'ana', order: '42' }, 600)],
  cases: [
    {
      name: 'fallback, security fan-out in quiet hours, deferred marketing',
      kind: 'example',
      input: [
        shipped,
        otp,
        sale,
        { op: 'user', id: 'ana', channels: ['email', 'sms', 'push'], quiet: [22, 7], optOut: [] },
        send('k1', 'ana', 'shipped', { name: 'ana', order: '42' }, 600),
        { op: 'outage', channel: 'email', down: true },
        send('k2', 'ana', 'shipped', { name: 'ana', order: '43' }, 610),
        send('k3', 'ana', 'otp', { code: '1234' }, 1380),
        send('k4', 'ana', 'sale', { name: 'ana' }, 1390),
        { op: 'tick', at: 1860 },
      ],
      expected: [
        'template shipped (transactional)',
        'template otp (security)',
        'template sale (marketing)',
        'ana: email > sms > push; quiet 22:00–07:00',
        'N1 sent via email — Hi ana, order 42 has shipped',
        'email down',
        'N2 sent via sms — Hi ana, order 43 has shi…',
        'N3 sent via sms, push — Your code is 1234',
        'N4 deferred to day 1 07:00',
        'N4 sent via sms — ana, 20% off today',
      ],
      why: 'Email is down so SMS takes over (and truncates). At 23:00 the code still goes out on every reachable channel; the sale waits until 07:00 the next day.',
    },
    {
      name: 'dedup window and daily marketing cap',
      kind: 'edge',
      input: [sale, { op: 'user', id: 'bo', channels: ['push'], quiet: null, optOut: [] }, send('k1', 'bo', 'sale', { name: 'bo' }, 100), send('k1', 'bo', 'sale', { name: 'bo' }, 150), send('k2', 'bo', 'sale', { name: 'bo' }, 200), send('k3', 'bo', 'sale', { name: 'bo' }, 300), send('k1', 'bo', 'sale', { name: 'bo' }, 1500)],
      expected: [
        'template sale (marketing)',
        'bo: push; no quiet hours',
        'N1 sent via push — [app] bo, 20% off today',
        'duplicate of N1 (ignored)',
        'N2 sent via push — [app] bo, 20% off today',
        'N3 dropped: marketing cap 2 per day reached',
        'N4 sent via push — [app] bo, 20% off today',
      ],
      why: 'The retry within 60 minutes is ignored; the third sale that day is dropped; next day the key and the cap are fresh.',
    },
    {
      name: 'opt-out and total outage',
      kind: 'failure',
      input: [shipped, otp, sale, { op: 'user', id: 'cy', channels: ['email'], quiet: null, optOut: ['marketing'] }, send('k1', 'cy', 'sale', { name: 'cy' }, 10), { op: 'outage', channel: 'email', down: true }, send('k2', 'cy', 'shipped', { name: 'cy', order: '7' }, 600), send('k3', 'cy', 'otp', { code: '9' }, 601), { op: 'outage', channel: 'email', down: false }, { op: 'tick', at: 700 }],
      expected: [
        'template shipped (transactional)',
        'template otp (security)',
        'template sale (marketing)',
        'cy: email; no quiet hours; opted out of marketing',
        'N1 dropped: cy opted out of marketing',
        'email down',
        'N2 failed: no channel reachable',
        'N3 failed: no channel reachable',
        'email up',
        'nothing due',
      ],
      why: 'Opt-out is honoured; with the only channel down even security fails visibly.',
    },
  ],
  invalid: [
    { name: 'opting out of security', input: [{ op: 'user', id: 'x', channels: ['email'], quiet: null, optOut: ['security'] }], error: 'cannot be opted out', why: 'Security messages are mandatory.' },
    { name: 'missing placeholder value', input: [shipped, { op: 'user', id: 'ana', channels: ['email'], quiet: null, optOut: [] }, send('k1', 'ana', 'shipped', { name: 'ana' }, 0)], error: 'Missing value for {order}', why: 'A half-filled message must not go out.' },
    { name: 'unknown channel', input: [{ op: 'user', id: 'ana', channels: ['fax'], quiet: null, optOut: [] }], error: 'Unknown channel', why: 'Not registered.' },
  ],
  edgeCases: ['Quiet hours that do not wrap (13–14).', 'A message sent exactly when quiet hours end.', 'A deferred message whose channels are down at release time.', 'The same key reused after 60 minutes.'],
  extensions: ['Retries with backoff per channel before falling back.', 'Per-user digest: batch marketing into one daily message.', 'Delivery receipts and read tracking.', 'Localised templates per user language.'],
  alternatives: [
    { name: 'Each team calls email/SMS providers directly', tradeoff: 'No platform to build; no shared preferences, caps or quiet hours.' },
    { name: 'One big if-else for policies', tradeoff: 'Short at first; every new policy edits the same method.' },
  ],
  tradeoffs: [
    { decision: 'Security routing', chose: 'All reachable channels', gaveUp: 'Fewer messages for the user.' },
    { decision: 'Cap counting', chose: 'At acceptance', gaveUp: 'Counting only what was actually delivered.' },
  ],
  hints: [
    'List every reason a message might not go out right now. Which are drops and which are delays?',
    'Should a login code respect quiet hours? Should a sale?',
    'Templates render text; an ordered list of rules returns drop/defer/pass; a routing strategy per category chooses channels; channels render for their medium.',
  ],
  rubric: [
    { dimension: 'Policy design', weak: 'Inline checks.', solid: 'Separate checks.', strong: 'Ordered rule chain with drop vs defer, rules notified on acceptance.' },
    { dimension: 'Routing', weak: 'One channel.', solid: 'Fallback.', strong: 'Per-category strategy with fan-out for security.' },
    { dimension: 'Reliability', weak: 'Duplicates possible.', solid: 'Dedup.', strong: 'Dedup window, visible failures, deferral queue.' },
    { dimension: 'User control', weak: 'None.', solid: 'Opt-out.', strong: 'Opt-out, quiet hours, caps — with mandatory security.' },
  ],
  requirementChanges: [
    { change: 'Limit any user to 10 notifications per day across categories.', impact: 'A new policy.', response: 'A FatigueRule added before QuietHoursRule; security exempt.' },
    { change: 'WhatsApp channel.', impact: 'New medium.', response: 'A WhatsAppChannel registered in the registry; users list it in their order.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Quiet 22–7. A transactional message is sent at day 0 06:30. When is it delivered?', options: ['day 0 07:00', 'day 1 07:00', 'immediately'], answer: 0, why: '06:30 is inside quiet hours; they end at 07:00 the same day.' },
    { competency: 'conceptual', prompt: 'Why is dedup checked before the rules, not after?', answer: 'A retried request must return the first outcome and must not count against caps or create a second notification id.', why: 'Rules have side effects (counters).' },
  ],
};
