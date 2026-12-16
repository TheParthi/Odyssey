# Planted bug: the WhatsApp channel was copied from the SMS channel and still cuts the text to 24 characters.
# Multi-channel Notification Platform (lld-27): the reference design in Python.
import re
from abc import ABC, abstractmethod
from dataclasses import dataclass

DAY = 1440


def js_str(v):
    """String(v) as JavaScript would print it."""
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    if v is None:
        return "null"
    return str(v)


def clock(at):
    m = at % DAY
    return f"day {at // DAY} {m // 60:02d}:{m % 60:02d}"


class Channel(ABC):
    name = ""

    @abstractmethod
    def render(self, text): ...


class EmailChannel(Channel):
    name = "email"

    def render(self, text):
        return text


class SmsChannel(Channel):
    name = "sms"

    def render(self, text):
        return f"{text[:24]}…" if len(text) > 24 else text


class WhatsAppChannel(Channel):
    name = "whatsapp"

    def render(self, text):
        return f"WA: {text[:24] + '…' if len(text) > 24 else text}"


class PushChannel(Channel):
    name = "push"

    def render(self, text):
        return f"[app] {text}"


class ChannelRegistry:
    def __init__(self):
        self.channels = {c.name: c for c in (EmailChannel(), SmsChannel(), PushChannel(), WhatsAppChannel())}
        self.down = set()

    def get(self, name):
        c = self.channels.get(name)
        if c is None:
            raise ValueError(f"Unknown channel {name}")
        return c

    def set_down(self, name, down):
        self.get(name)
        if down:
            self.down.add(name)
        else:
            self.down.discard(name)

    def reachable(self, names):
        return [self.get(n) for n in names if n not in self.down]


class Template:
    def __init__(self, event, category, text):
        self.event = event
        self.category = category
        self.text = text

    def render(self, data):
        def sub(m):
            key = m.group(1)
            if key not in data:
                raise ValueError(f"Missing value for {{{key}}} in {self.event}")
            return js_str(data[key])

        return re.sub(r"\{(\w+)\}", sub, self.text, flags=re.ASCII)


class UserProfile:
    def __init__(self, id_, channels, quiet, opt_out):
        self.id = id_
        self.channels = channels
        self.quiet = quiet
        self.opt_out = opt_out

    def is_quiet(self, at):
        """Quiet hours may wrap midnight, e.g. 22 -> 7."""
        if self.quiet is None:
            return False
        m = at % DAY
        from_, to = self.quiet[0] * 60, self.quiet[1] * 60
        return (m >= from_ or m < to) if from_ > to else (from_ <= m < to)

    def quiet_ends(self, at):
        end = (at // DAY) * DAY + (self.quiet[1] if self.quiet is not None else 0) * 60
        return end if end > at else end + DAY


class Notification:
    def __init__(self, id_, user, category, text, at):
        self.id = id_
        self.user = user
        self.category = category
        self.text = text
        self.at = at

    def day(self):
        return self.at // DAY


@dataclass
class Drop:
    reason: str


@dataclass
class Defer:
    until: int


class DeliveryRule(ABC):
    @abstractmethod
    def check(self, n): ...

    def accepted(self, n):
        pass  # Stateless by default.


class OptOutRule(DeliveryRule):
    def check(self, n):
        return Drop(f"{n.user.id} opted out of {n.category}") if n.category in n.user.opt_out else None


class MarketingCapRule(DeliveryRule):
    def __init__(self, per_day):
        self.counts = {}
        self.per_day = per_day

    def key(self, n):
        return f"{n.user.id}|{n.day()}"

    def check(self, n):
        if n.category != "marketing":
            return None
        if self.counts.get(self.key(n), 0) >= self.per_day:
            return Drop(f"marketing cap {self.per_day} per day reached")
        return None

    def accepted(self, n):
        if n.category == "marketing":
            self.counts[self.key(n)] = self.counts.get(self.key(n), 0) + 1


class QuietHoursRule(DeliveryRule):
    def check(self, n):
        # Security messages (login codes, fraud alerts) are never held back.
        if n.category == "security" or not n.user.is_quiet(n.at):
            return None
        return Defer(n.user.quiet_ends(n.at))


class RoutingStrategy(ABC):
    @abstractmethod
    def route(self, user, registry): ...


class FirstReachable(RoutingStrategy):
    def route(self, user, registry):
        return registry.reachable(user.channels)[:1]


class AllReachable(RoutingStrategy):
    def route(self, user, registry):
        return registry.reachable(user.channels)


@dataclass
class Seen:
    id: str
    at: int


@dataclass
class Deferred:
    n: Notification
    until: int


class NotificationService:
    def __init__(self, registry, rules, routing):
        self.templates = {}
        self.users = {}
        self.seen = {}
        self.deferred = []
        self.count = 0
        self.registry = registry
        self.rules = rules
        self.routing = routing

    def add_template(self, tpl):
        self.templates[tpl.event] = tpl
        return f"template {tpl.event} ({tpl.category})"

    def add_user(self, u):
        if "security" in u.opt_out:
            raise ValueError("Security messages cannot be opted out")
        for c in u.channels:
            self.registry.get(c)
        self.users[u.id] = u
        if u.quiet is None:
            quiet = "no quiet hours"
        else:
            quiet = f"quiet {js_str(u.quiet[0]).rjust(2, '0')}:00–{js_str(u.quiet[1]).rjust(2, '0')}:00"
        out = "" if not u.opt_out else f"; opted out of {', '.join(u.opt_out)}"
        return f"{u.id}: {' > '.join(u.channels)}; {quiet}{out}"

    def send(self, key, user_id, event, data, at):
        user = self.users.get(user_id)
        if user is None:
            raise ValueError(f"Unknown user {user_id}")
        tpl = self.templates.get(event)
        if tpl is None:
            raise ValueError(f"Unknown template {event}")
        text = tpl.render(data)
        earlier = self.seen.get(key)
        if earlier is not None and at - earlier.at <= 60:
            return f"duplicate of {earlier.id} (ignored)"
        self.count += 1
        n = Notification(f"N{self.count}", user, tpl.category, text, at)
        self.seen[key] = Seen(n.id, at)
        for rule in self.rules:
            v = rule.check(n)
            if v is None:
                continue
            if isinstance(v, Drop):
                return f"{n.id} dropped: {v.reason}"
            for r in self.rules:
                r.accepted(n)
            self.deferred.append(Deferred(n, v.until))
            return f"{n.id} deferred to {clock(v.until)}"
        for r in self.rules:
            r.accepted(n)
        return self.deliver(n)

    def tick(self, at):
        due = sorted((d for d in self.deferred if d.until <= at), key=lambda d: (d.until, int(d.n.id[1:])))
        for d in due:
            self.deferred.remove(d)
        return "nothing due" if not due else " | ".join(self.deliver(d.n) for d in due)

    def deliver(self, n):
        channels = self.routing[n.category].route(n.user, self.registry)
        if not channels:
            return f"{n.id} failed: no channel reachable"
        first = channels[0]
        return f"{n.id} sent via {', '.join(c.name for c in channels)} — {first.render(n.text)}"


def simulate(ops):
    all_ = AllReachable()
    first = FirstReachable()
    svc = NotificationService(ChannelRegistry(), [OptOutRule(), MarketingCapRule(2), QuietHoursRule()],
                              {"security": all_, "transactional": first, "marketing": first})
    out = []
    for o in ops:
        op = o.get("op")
        if op == "template":
            out.append(svc.add_template(Template(o.get("event"), o.get("category"), o.get("text"))))
        elif op == "user":
            opt_out = dict.fromkeys(o.get("optOut") or [])
            out.append(svc.add_user(UserProfile(o.get("id"), o.get("channels"), o.get("quiet"), opt_out)))
        elif op == "outage":
            svc.registry.set_down(o.get("channel"), o.get("down"))
            out.append(f"{o.get('channel')} {'down' if o.get('down') else 'up'}")
        elif op == "send":
            out.append(svc.send(o.get("key"), o.get("user"), o.get("event"), o.get("data"), o.get("at")))
        elif op == "tick":
            out.append(svc.tick(o.get("at")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
