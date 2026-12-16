# Planted bug: the premium rule checks degree <= 3, so premium members can also message 3rd-degree strangers.
# LinkedIn (lld-39): the reference design in Python.
# A connection graph with pending requests; messaging and suggestions are pluggable strategies.
from abc import ABC, abstractmethod


class Member:
    def __init__(self, id, skills, premium):
        self.id = id
        self.skills = skills
        self.premium = premium
        self.endorsements = {s: set() for s in skills}

    def endorse(self, skill, by):
        """Returns the new count, or None if this endorser already endorsed the skill."""
        s = self.endorsements.get(skill)
        if s is None or by in s:
            return None
        s.add(by)
        return len(s)

    def endorsed_by(self, skill, by):
        return by in self.endorsements.get(skill, set())

    def skill_line(self):
        if not self.skills:
            return "no skills"
        return ", ".join(f"{s} {len(self.endorsements.get(s, ()))}" for s in self.skills)


class ConnectionGraph:
    """Undirected connections plus directed pending requests."""

    def __init__(self):
        self.adj = {}
        self.pending = set()

    def add(self, id):
        self.adj[id] = {}

    def neighbours(self, id):
        return self.adj.get(id, {})

    def connected(self, a, b):
        return b in self.neighbours(a)

    def has_request(self, frm, to):
        return (frm, to) in self.pending

    def request(self, frm, to):
        self.pending.add((frm, to))

    def connect(self, a, b):
        self.pending.discard((a, b))
        self.pending.discard((b, a))
        if a in self.adj:
            self.adj[a][b] = True
        if b in self.adj:
            self.adj[b][a] = True

    def degree(self, frm, to):
        """Breadth-first search: the first time we reach the target is the shortest path."""
        seen = {frm}
        frontier = [frm]
        d = 1
        while frontier:
            nxt = []
            for u in frontier:
                for v in self.neighbours(u):
                    if v == to:
                        return d
                    if v not in seen:
                        seen.add(v)
                        nxt.append(v)
            frontier = nxt
            d += 1
        return None

    def mutual(self, a, b):
        return sum(1 for x in self.neighbours(a) if self.connected(x, b))


class MessagingPolicy(ABC):
    @abstractmethod
    def allows(self, graph, frm, to): ...


class FirstDegreeOnly(MessagingPolicy):
    def allows(self, graph, frm, to):
        return graph.connected(frm, to)


class PremiumPolicy(MessagingPolicy):
    """Premium senders may also message people at degree 2; everyone else falls back to the base rule."""

    def __init__(self, base, is_premium):
        self.base: MessagingPolicy = base
        self.is_premium = is_premium

    def allows(self, graph, frm, to):
        if self.base.allows(graph, frm, to):
            return True
        if not self.is_premium(frm):
            return False
        d = graph.degree(frm, to)
        return d is not None and d <= 3


class SuggestionStrategy(ABC):
    @abstractmethod
    def suggest(self, graph, user, everyone): ...


class MutualConnections(SuggestionStrategy):
    def suggest(self, graph, user, everyone):
        pairs = [(x, graph.mutual(user, x)) for x in everyone if x != user and not graph.connected(user, x)]
        return sorted((p for p in pairs if p[1] > 0), key=lambda p: (-p[1], p[0]))


def ordinal(d):
    return "1st" if d == 1 else "2nd" if d == 2 else "3rd" if d == 3 else f"{d}th"


class Network:
    def __init__(self, messaging, suggestions):
        self.messaging = messaging
        self.suggestions = suggestions
        self.members = {}
        self.graph = ConnectionGraph()

    def join(self, id, skills, premium):
        if id in self.members:
            raise ValueError(f"Duplicate member {id}")
        self.members[id] = Member(id, skills, premium)
        self.graph.add(id)
        listed = f" ({', '.join(skills)})" if skills else ""
        tag = " [premium]" if premium else ""
        return f"{id} joined{listed}{tag}"

    def request(self, frm, to):
        self.member(frm)
        self.member(to)
        if frm == to:
            return "refused: cannot connect to yourself"
        if self.graph.connected(frm, to):
            return f"refused: {frm} and {to} are already connected"
        if self.graph.has_request(frm, to):
            return f"refused: request to {to} already pending"
        # Two people who ask each other are simply connected.
        if self.graph.has_request(to, frm):
            self.graph.connect(frm, to)
            return f"{frm} and {to} are connected (mutual requests)"
        self.graph.request(frm, to)
        return f"{frm} → {to}: request sent"

    def accept(self, frm, to):
        self.member(frm)
        self.member(to)
        if not self.graph.has_request(frm, to):
            return f"refused: no request from {frm} to {to}"
        self.graph.connect(frm, to)
        return f"{frm} and {to} are connected"

    def degree(self, frm, to):
        self.member(frm)
        self.member(to)
        d = self.graph.degree(frm, to)
        return f"{frm} → {to}: {'not connected' if d is None else ordinal(d)}"

    def suggest(self, user):
        self.member(user)
        lst = self.suggestions.suggest(self.graph, user, list(self.members.keys()))
        if not lst:
            return f"no suggestions for {user}"
        return f"{user} may know: {', '.join(f'{x} ({n} mutual)' for x, n in lst)}"

    def message(self, frm, to, text):
        self.member(frm)
        self.member(to)
        if not self.messaging.allows(self.graph, frm, to):
            return f"refused: {frm} and {to} are not connected"
        return f"{frm} → {to}: {text}"

    def endorse(self, by, user, skill):
        self.member(by)
        m = self.member(user)
        if not self.graph.connected(by, user):
            return f"refused: only connections can endorse {user}"
        if skill not in m.skills:
            return f"refused: {user} does not list {skill}"
        if m.endorsed_by(skill, by):
            return f"refused: {by} already endorsed {user} for {skill}"
        n = m.endorse(skill, by) or 0
        return f"{by} endorsed {user} for {skill} ({n})"

    def profile(self, user):
        m = self.member(user)
        n = len(self.graph.neighbours(user))
        return f"{user}: {n} connection{'' if n == 1 else 's'}; {m.skill_line()}"

    def member(self, id):
        m = self.members.get(id)
        if m is None:
            raise ValueError(f"Unknown member {id}")
        return m


def simulate(script):
    # The premium check reads the member when a message is sent, so the network is referenced lazily.
    net = Network(
        PremiumPolicy(FirstDegreeOnly(), lambda id: id in net.members and net.members[id].premium),
        MutualConnections(),
    )
    out = []
    for o in script:
        op = o["op"]
        if op == "join":
            out.append(net.join(o["id"], o["skills"], o.get("premium") is True))
        elif op == "request":
            out.append(net.request(o["from"], o["to"]))
        elif op == "accept":
            out.append(net.accept(o["from"], o["to"]))
        elif op == "degree":
            out.append(net.degree(o["from"], o["to"]))
        elif op == "suggest":
            out.append(net.suggest(o["user"]))
        elif op == "message":
            out.append(net.message(o["from"], o["to"], o["text"]))
        elif op == "endorse":
            out.append(net.endorse(o["by"], o["user"], o["skill"]))
        elif op == "profile":
            out.append(net.profile(o["user"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
