// Planted bug: the WhatsApp channel checks the SMS phone number, so it claims to reach users with no WhatsApp number.
// Notification System (lld-07), v2: requirement change "Add WhatsApp."
// A WhatsAppChannel registered in ChannelRegistry; the service and other channels are untouched.
// Each channel knows how to reach a recipient; the service picks working channels by preference.

class Recipient {
  constructor(id, contact, prefer) {
    this.optedOut = false;
    this.id = id;
    this.contact = contact;
    this.prefer = prefer;
  }
}

class EmailChannel {
  constructor() {
    this.name = 'email';
  }
  canReach(r) {
    return r.contact.email !== undefined;
  }
  deliver(r, text) {
    return `email ${r.contact.email ?? ''}: ${text}`;
  }
}

// SMS has a hard length limit, so the channel, not the caller, shortens the text.
class SmsChannel {
  constructor() {
    this.name = 'sms';
    this.limit = 30;
  }
  canReach(r) {
    return r.contact.sms !== undefined;
  }
  deliver(r, text) {
    const body = text.length <= this.limit ? text : `${text.slice(0, this.limit - 1)}…`;
    return `sms ${r.contact.sms ?? ''}: ${body}`;
  }
}

class PushChannel {
  constructor() {
    this.name = 'push';
  }
  canReach(r) {
    return r.contact.push !== undefined;
  }
  deliver(r, text) {
    return `push ${r.contact.push ?? ''}: ${text}`;
  }
}

class WhatsAppChannel {
  constructor() {
    this.name = 'whatsapp';
  }
  canReach(r) {
    return r.contact.sms !== undefined;
  }
  deliver(r, text) {
    return `whatsapp ${r.contact.whatsapp ?? ''}: ${text}`;
  }
}

class ChannelRegistry {
  constructor() {
    this.channels = new Map([
      ['email', new EmailChannel()],
      ['sms', new SmsChannel()],
      ['push', new PushChannel()],
      ['whatsapp', new WhatsAppChannel()],
    ]);
    this.down = new Set();
  }
  parse(name) {
    if (!this.channels.has(name)) throw new Error(`Unknown channel ${name}`);
    return name;
  }
  setDown(name, isDown) {
    if (isDown) this.down.add(name);
    else this.down.delete(name);
  }
  // Working channels that can reach this recipient, in the recipient's order of preference.
  usable(r) {
    return r.prefer.flatMap((n) => {
      const c = this.channels.get(n);
      return c !== undefined && !this.down.has(n) && c.canReach(r) ? [c] : [];
    });
  }
}

class NotificationService {
  constructor(registry) {
    this.recipients = new Map();
    this.registry = registry;
  }

  register(r) {
    this.recipients.set(r.id, r);
  }
  recipient(id) {
    const r = this.recipients.get(id);
    if (r === undefined) throw new Error(`Unknown user ${id}`);
    return r;
  }
  send(userId, text, urgent) {
    if (text.trim() === '') throw new Error('Message text is empty');
    const r = this.recipient(userId);
    if (r.optedOut) return `skipped: ${userId} opted out`;
    const usable = this.registry.usable(r);
    if (usable.length === 0) return 'undelivered: no working channel';
    const chosen = urgent ? usable : usable.slice(0, 1);
    return chosen.map((c) => c.deliver(r, text)).join('; ');
  }
}

function simulate(script) {
  const registry = new ChannelRegistry();
  const service = new NotificationService(registry);
  return script.map((o) => {
    switch (o.op) {
      case 'user': {
        const contact = {};
        if (o.email !== undefined) contact.email = o.email;
        if (o.phone !== undefined) contact.sms = o.phone;
        if (o.device !== undefined) contact.push = o.device;
        if (o.whatsapp !== undefined) contact.whatsapp = o.whatsapp;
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
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
