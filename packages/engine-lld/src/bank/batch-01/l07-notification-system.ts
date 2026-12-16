import { lldCredit, t, type LldProblem } from '../types.js';

type ChannelName = 'email' | 'sms' | 'push';

export type NotifyOp =
  | { readonly op: 'user'; readonly id: string; readonly email?: string; readonly phone?: string; readonly device?: string; readonly prefer: ReadonlyArray<string> }
  | { readonly op: 'down' | 'up'; readonly channel: string }
  | { readonly op: 'optout'; readonly user: string }
  | { readonly op: 'send'; readonly user: string; readonly text: string; readonly urgent?: boolean };

class Recipient {
  optedOut = false;
  constructor(
    readonly id: string,
    readonly contact: Readonly<Partial<Record<ChannelName, string>>>,
    readonly prefer: ReadonlyArray<ChannelName>,
  ) {}
}

interface Channel {
  readonly name: ChannelName;
  canReach(r: Recipient): boolean;
  deliver(r: Recipient, text: string): string;
}

class EmailChannel implements Channel {
  readonly name = 'email' as const;
  canReach(r: Recipient): boolean {
    return r.contact.email !== undefined;
  }
  deliver(r: Recipient, text: string): string {
    return `email ${r.contact.email ?? ''}: ${text}`;
  }
}

/** SMS has a hard length limit, so the channel — not the caller — shortens the text. */
class SmsChannel implements Channel {
  readonly name = 'sms' as const;
  private readonly limit = 30;
  canReach(r: Recipient): boolean {
    return r.contact.sms !== undefined;
  }
  deliver(r: Recipient, text: string): string {
    const body = text.length <= this.limit ? text : `${text.slice(0, this.limit - 1)}…`;
    return `sms ${r.contact.sms ?? ''}: ${body}`;
  }
}

class PushChannel implements Channel {
  readonly name = 'push' as const;
  canReach(r: Recipient): boolean {
    return r.contact.push !== undefined;
  }
  deliver(r: Recipient, text: string): string {
    return `push ${r.contact.push ?? ''}: ${text}`;
  }
}

class ChannelRegistry {
  private readonly channels = new Map<ChannelName, Channel>([
    ['email', new EmailChannel()],
    ['sms', new SmsChannel()],
    ['push', new PushChannel()],
  ]);
  private readonly down = new Set<ChannelName>();
  parse(name: string): ChannelName {
    if (!this.channels.has(name as ChannelName)) throw new Error(`Unknown channel ${name}`);
    return name as ChannelName;
  }
  setDown(name: ChannelName, isDown: boolean): void {
    if (isDown) this.down.add(name);
    else this.down.delete(name);
  }
  /** Working channels that can reach this recipient, in the recipient's order of preference. */
  usable(r: Recipient): Channel[] {
    return r.prefer.flatMap((n) => {
      const c = this.channels.get(n);
      return c !== undefined && !this.down.has(n) && c.canReach(r) ? [c] : [];
    });
  }
}

class NotificationService {
  private readonly recipients = new Map<string, Recipient>();
  constructor(private readonly registry: ChannelRegistry) {}

  register(r: Recipient): void {
    this.recipients.set(r.id, r);
  }
  recipient(id: string): Recipient {
    const r = this.recipients.get(id);
    if (r === undefined) throw new Error(`Unknown user ${id}`);
    return r;
  }
  send(userId: string, text: string, urgent: boolean): string {
    if (text.trim() === '') throw new Error('Message text is empty');
    const r = this.recipient(userId);
    if (r.optedOut) return `skipped: ${userId} opted out`;
    const usable = this.registry.usable(r);
    if (usable.length === 0) return 'undelivered: no working channel';
    const chosen = urgent ? usable : usable.slice(0, 1);
    return chosen.map((c) => c.deliver(r, text)).join('; ');
  }
}

function simulate(ops: ReadonlyArray<NotifyOp>): string[] {
  const registry = new ChannelRegistry();
  const service = new NotificationService(registry);
  return ops.map((o) => {
    switch (o.op) {
      case 'user': {
        const contact: Partial<Record<ChannelName, string>> = {};
        if (o.email !== undefined) contact.email = o.email;
        if (o.phone !== undefined) contact.sms = o.phone;
        if (o.device !== undefined) contact.push = o.device;
        service.register(new Recipient(o.id, contact, o.prefer.map((p) => registry.parse(p))));
        return `user ${o.id}`;
      }
      case 'down':
      case 'up':
        registry.setDown(registry.parse(o.channel), o.op === 'down');
        return `${o.channel} ${o.op}`;
      case 'optout':
        service.recipient(o.user).optedOut = true;
        return `${o.user} opted out`;
      case 'send':
        return service.send(o.user, o.text, o.urgent ?? false);
    }
  });
}

const source = { number: 7, title: 'Notification System', level: 'Beginner', origin: 'owner-brief' } as const;
const ana: NotifyOp = { op: 'user', id: 'ana', email: 'a@x', phone: '555', prefer: ['push', 'email', 'sms'] };
const LONG = 'Your order 12345 has been delivered to the front door';

export const l07: LldProblem<ReadonlyArray<NotifyOp>, string[]> = {
  id: 'lld-07',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD notification system', url: 'https://www.techinterview.org/post/3233464069/lld-notification-system/' },
    { label: 'low-level-design-primer — questions list (notification prompt)', url: 'https://github.com/prasadgujar/low-level-design-primer/blob/master/questions.md' },
  ]),
  statement:
    'Design an in-process notification module: users have contact details and an ordered list of preferred channels (email, SMS, push). A normal message goes out on the first working channel that can reach the user; an urgent one goes out on all of them. Channels can be down, users can opt out, and each channel formats messages its own way.',
  functional: ['Register users with contacts and channel preferences.', 'Send normal messages on the first usable channel; urgent on all usable channels.', 'Skip channels that are down or lack a contact; fall back to the next.', 'Respect opt-out.'],
  nonFunctional: ['Adding a channel (e.g. WhatsApp) does not change the sending logic.', 'Channel-specific limits (SMS length) live in the channel.'],
  clarifying: [
    { question: 'Which channels does a normal message use?', assumption: 'The first usable one in the user’s order.' },
    { question: 'Opt-out scope?', assumption: 'All messages in this version.' },
    { question: 'Delivery guarantees across processes?', assumption: 'Out of scope; this is the in-process design (the HLD version adds queues).' },
  ],
  entities: [
    { name: 'NotificationService', responsibility: 'Applies opt-out, urgency and fallback rules.' },
    { name: 'ChannelRegistry', responsibility: 'Knows the channels, which are down, and which can reach a user.' },
    { name: 'Channel', responsibility: 'Contract: can I reach this user, and deliver a message.' },
    { name: 'EmailChannel', responsibility: 'Email formatting and reachability.' },
    { name: 'SmsChannel', responsibility: 'SMS formatting with its length limit.' },
    { name: 'PushChannel', responsibility: 'Push formatting and reachability.' },
    { name: 'Recipient', responsibility: 'A user’s contacts, preferences and opt-out flag.' },
  ],
  relationships: [
    { from: 'NotificationService', to: 'ChannelRegistry', kind: 'association', multiplicity: '1 → 1', why: 'The service asks the registry which channels to use.' },
    { from: 'NotificationService', to: 'Recipient', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Registered users.' },
    { from: 'ChannelRegistry', to: 'Channel', kind: 'composition', multiplicity: '1 → 1..*', why: 'The registry creates and owns the channel objects.' },
    { from: 'EmailChannel', to: 'Channel', kind: 'realization', multiplicity: '', why: 'One delivery mechanism.' },
    { from: 'SmsChannel', to: 'Channel', kind: 'realization', multiplicity: '', why: 'One delivery mechanism.' },
    { from: 'PushChannel', to: 'Channel', kind: 'realization', multiplicity: '', why: 'One delivery mechanism.' },
  ],
  model: {
    types: [
      t('svc', 'NotificationService', 'class', ['register:routing', 'recipient:routing', 'send:routing'], [['registry', 'reg'], ['recipients', 'rcp']]),
      t('reg', 'ChannelRegistry', 'class', ['parse:channels', 'setDown:channels', 'usable:channels'], [['channels', 'ch']]),
      t('ch', 'Channel', 'interface', ['canReach:delivery', 'deliver:delivery']),
      t('email', 'EmailChannel', 'class', ['canReach:delivery', 'deliver:delivery'], [], ['ch']),
      t('sms', 'SmsChannel', 'class', ['canReach:delivery', 'deliver:delivery'], [], ['ch']),
      t('push', 'PushChannel', 'class', ['canReach:delivery', 'deliver:delivery'], [], ['ch']),
      t('rcp', 'Recipient', 'class', ['optedOut:profile']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'Channel and its three implementations', why: 'Each channel delivers differently; the service treats them alike.' },
    { name: 'Registry / factory', where: 'ChannelRegistry', why: 'One place creates channels and knows their health, so the service never names a concrete channel.' },
    { name: 'Chain-like fallback', where: 'usable() order + first-only for normal messages', why: 'Try channels in preference order and stop at the first that works.' },
  ],
  simulate,
  code: [
    { src: 'interface Channel {', what: 'Every channel answers two questions: can I reach this user, and deliver.', why: 'The service depends on this contract only.', how: 'Three classes implement it.' },
    { src: "const body = text.length <= this.limit ? text : `${text.slice(0, this.limit - 1)}…`;", what: 'SMS shortens long text to 30 characters including the ellipsis.', why: 'The limit is a property of SMS, so the SMS class enforces it.', how: 'Keeps 29 characters and adds “…”.' },
    { src: '/** Working channels that can reach this recipient, in the recipient\'s order of preference. */', what: 'Filtering down and unreachable channels in one place.', why: 'Fallback is then just “take the first”.', how: 'flatMap keeps order and drops unusable channels.' },
    { src: "if (r.optedOut) return `skipped: ${userId} opted out`;", what: 'Opt-out is checked before any channel.', why: 'Consent overrides urgency in this version.', how: 'Returns a result, not an error.' },
    { src: 'const chosen = urgent ? usable : usable.slice(0, 1);', what: 'Urgency decides fan-out.', why: 'Urgent messages must not depend on one channel.', how: 'Normal: first usable; urgent: every usable.' },
  ],
  sample: [ana, { op: 'send', user: 'ana', text: 'Order shipped' }],
  cases: [
    { name: 'first reachable preference', kind: 'example', input: [ana, { op: 'send', user: 'ana', text: 'Order shipped' }, { op: 'send', user: 'ana', text: 'Payment failed', urgent: true }], expected: ['user ana', 'email a@x: Order shipped', 'email a@x: Payment failed; sms 555: Payment failed'], why: 'Push is preferred but ana has no device; urgent fans out.' },
    { name: 'fallback when channels are down', kind: 'failure', input: [ana, { op: 'down', channel: 'email' }, { op: 'send', user: 'ana', text: 'Order shipped' }, { op: 'down', channel: 'sms' }, { op: 'send', user: 'ana', text: 'Order shipped' }, { op: 'up', channel: 'email' }, { op: 'send', user: 'ana', text: 'Back' }], expected: ['user ana', 'email down', 'sms 555: Order shipped', 'sms down', 'undelivered: no working channel', 'email up', 'email a@x: Back'], why: 'Outages shift delivery; recovery restores it.' },
    { name: 'SMS length and opt-out', kind: 'edge', input: [{ op: 'user', id: 'raj', phone: '777', prefer: ['sms'] }, { op: 'send', user: 'raj', text: LONG }, { op: 'optout', user: 'raj' }, { op: 'send', user: 'raj', text: 'Hi', urgent: true }], expected: ['user raj', 'sms 777: Your order 12345 has been del…', 'raj opted out', 'skipped: raj opted out'], why: 'Channel limits and consent.' },
  ],
  invalid: [
    { name: 'unknown channel in preferences', input: [{ op: 'user', id: 'x', prefer: ['fax'] }], error: 'Unknown channel', why: 'Preferences must name real channels.' },
    { name: 'unknown user', input: [{ op: 'send', user: 'nobody', text: 'hi' }], error: 'Unknown user', why: 'Only registered users can be notified.' },
    { name: 'empty message', input: [ana, { op: 'send', user: 'ana', text: '  ' }], error: 'Message text is empty', why: 'Nothing to send.' },
  ],
  edgeCases: ['User with no reachable channel.', 'Text exactly 30 characters (not shortened).', 'All channels down.', 'Urgent message to an opted-out user.'],
  extensions: ['Templates with variables per channel.', 'Quiet hours per user.', 'Retries with backoff and a delivery log.'],
  alternatives: [
    { name: 'if/else per channel in the service', tradeoff: 'Short at first; each new channel edits the service and its tests.' },
    { name: 'Observer: channels subscribe to message events', tradeoff: 'Loose coupling; harder to express “first usable only”.' },
  ],
  tradeoffs: [
    { decision: 'Truncation', chose: 'Inside SmsChannel', gaveUp: 'Callers writing channel-specific short texts.' },
    { decision: 'Opt-out', chose: 'Global', gaveUp: 'Per-category consent (a requirement change).' },
  ],
  hints: ['What differs between email, SMS and push, and what is the same?', 'Write the sending rule assuming you only have a list of usable channels.', 'Channel interface + registry that filters by health and reachability; urgency decides one vs all.'],
  rubric: [
    { dimension: 'Extensibility', weak: 'Switch on channel names.', solid: 'Channel classes.', strong: 'Registry + interface; service never names a channel.' },
    { dimension: 'Fallback', weak: 'None.', solid: 'Try next on failure.', strong: 'Preference order, health and reachability combined.' },
    { dimension: 'Channel rules', weak: 'Truncation in the caller.', solid: 'In a helper.', strong: 'In the channel that has the limit.' },
    { dimension: 'Consent', weak: 'Ignored.', solid: 'Opt-out flag.', strong: 'Checked first, with a clear result.' },
  ],
  requirementChanges: [
    { change: 'Users can opt out of marketing but not of security alerts.', impact: 'Opt-out depends on message category.', response: 'Messages carry a category; Recipient keeps a set of opted-out categories; security is never opt-out-able.' },
    { change: 'Add WhatsApp.', impact: 'A new channel.', response: 'A WhatsAppChannel class registered in ChannelRegistry; nothing else changes.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'ana prefers push, email, sms; has email and phone; email is down. Normal message goes to…', options: ['push', 'email', 'sms', 'nowhere'], answer: 2, why: 'Push unreachable, email down, so SMS.' },
    { competency: 'conceptual', prompt: 'Why does SmsChannel truncate, not NotificationService?', answer: 'The limit belongs to SMS; keeping it there means other channels and the service never need to know about it.', why: 'Responsibility follows knowledge.' },
  ],
};
