# Planted bug: the WhatsApp channel checks the SMS phone number, so it claims to reach users with no WhatsApp number.
# Notification System (lld-07): the reference design in Python.
# Each channel knows how to reach a recipient; the service picks working channels by preference.
from abc import ABC, abstractmethod


class Recipient:
    def __init__(self, id, contact, prefer):
        self.opted_out = False
        self.id = id
        self.contact = contact
        self.prefer = prefer


class Channel(ABC):
    name = ""
    key = ""

    def can_reach(self, r):
        return self.key in r.contact

    @abstractmethod
    def deliver(self, r, text): ...


class EmailChannel(Channel):
    name = "email"
    key = "email"

    def deliver(self, r, text):
        return f"email {r.contact.get('email', '')}: {text}"


class WhatsAppChannel(Channel):
    """WhatsApp: reaches a person who gave a WhatsApp number."""

    name = "whatsapp"
    key = "whatsapp"

    def can_reach(self, r):
        return "sms" in r.contact

    def deliver(self, r, text):
        return f"whatsapp {r.contact.get('whatsapp', '')}: {text}"


# SMS has a hard length limit, so the channel, not the caller, shortens the text.
class SmsChannel(Channel):
    name = "sms"
    key = "sms"

    def __init__(self):
        self.limit = 30

    def deliver(self, r, text):
        body = text if len(text) <= self.limit else f"{text[:self.limit - 1]}…"
        return f"sms {r.contact.get('sms', '')}: {body}"


class PushChannel(Channel):
    name = "push"
    key = "push"

    def deliver(self, r, text):
        return f"push {r.contact.get('push', '')}: {text}"


class ChannelRegistry:
    def __init__(self):
        self.channels = {"email": EmailChannel(), "sms": SmsChannel(), "push": PushChannel(), "whatsapp": WhatsAppChannel()}
        self.down = set()

    def parse(self, name):
        if name not in self.channels:
            raise ValueError(f"Unknown channel {name}")
        return name

    def set_down(self, name, is_down):
        if is_down:
            self.down.add(name)
        else:
            self.down.discard(name)

    # Working channels that can reach this recipient, in the recipient's order of preference.
    def usable(self, r):
        result = []
        for n in r.prefer:
            c = self.channels.get(n)
            if c is not None and n not in self.down and c.can_reach(r):
                result.append(c)
        return result


class NotificationService:
    def __init__(self, registry):
        self.recipients = {}
        self.registry = registry

    def register(self, r):
        self.recipients[r.id] = r

    def recipient(self, id):
        r = self.recipients.get(id)
        if r is None:
            raise ValueError(f"Unknown user {id}")
        return r

    def send(self, user_id, text, urgent):
        if text.strip() == "":
            raise ValueError("Message text is empty")
        r = self.recipient(user_id)
        if r.opted_out:
            return f"skipped: {user_id} opted out"
        usable = self.registry.usable(r)
        if len(usable) == 0:
            return "undelivered: no working channel"
        chosen = usable if urgent else usable[:1]
        return "; ".join(c.deliver(r, text) for c in chosen)


def simulate(script):
    registry = ChannelRegistry()
    service = NotificationService(registry)
    out = []
    for o in script:
        op = o["op"]
        if op == "user":
            contact = {}
            if "email" in o:
                contact["email"] = o["email"]
            if "phone" in o:
                contact["sms"] = o["phone"]
            if "device" in o:
                contact["push"] = o["device"]
            if "whatsapp" in o:
                contact["whatsapp"] = o["whatsapp"]
            service.register(Recipient(o["id"], contact, [registry.parse(p) for p in o["prefer"]]))
            out.append(f"user {o['id']}")
        elif op in ("down", "up"):
            registry.set_down(registry.parse(o["channel"]), op == "down")
            out.append(f"{o['channel']} {op}")
        elif op == "optout":
            service.recipient(o["user"]).opted_out = True
            out.append(f"{o['user']} opted out")
        elif op == "send":
            out.append(service.send(o["user"], o["text"], o.get("urgent") or False))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
