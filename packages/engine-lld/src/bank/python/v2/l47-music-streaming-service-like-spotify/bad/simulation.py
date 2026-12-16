# Planted bug: each family member gets a fresh FamilyPlan, so the skips are not shared across the family.
# Music Streaming Service like Spotify (lld-47): the reference design in Python.
# Tiers decide skips and ads; a play counts when the track ends or after 30 seconds of listening.
import math
from abc import ABC, abstractmethod

COUNTED_AFTER_SECS = 30


def is_int(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and float(n).is_integer()


def js_mod(a, b):
    """JavaScript's %: the result takes the sign of the dividend."""
    return int(math.fmod(a, b))


class Track:
    def __init__(self, id, title, artist, secs):
        self.id = id
        self.title = title
        self.artist = artist
        self.secs = secs

    def label(self):
        return f'{self.id} "{self.title}" ({self.artist})'

    def length(self):
        return f"{self.secs // 60}:{str(self.secs % 60).zfill(2)}"


class Tier(ABC):
    @abstractmethod
    def name(self): ...

    @abstractmethod
    def skips_per_session(self): ...

    @abstractmethod
    def ad_every(self): ...

    def plan(self):
        """The shared family plan, or None for tiers that have none."""
        return None


class FreeTier(Tier):
    def name(self):
        return "free"

    def skips_per_session(self):
        return 2

    def ad_every(self):
        return 2


SHARED_SKIPS = 3


class FamilyPlan:
    def __init__(self, name):
        self.name = name
        self.skips_used = 0

    def take_skip(self):
        """The whole family shares one pool; starting a playlist does not refill it."""
        if self.skips_used >= SHARED_SKIPS:
            return False
        self.skips_used += 1
        return True


class FamilyTier(Tier):
    """A family member's tier: no per-session limit and no ads, but skips come from the shared plan."""

    def __init__(self, plan):
        self.shared = plan

    def name(self):
        return f"family {self.shared.name}"

    def skips_per_session(self):
        return None

    def ad_every(self):
        return None

    def plan(self):
        return self.shared


class PremiumTier(Tier):
    def name(self):
        return "premium"

    def skips_per_session(self):
        return None

    def ad_every(self):
        return None


class User:
    def __init__(self, name, tier):
        self.name = name
        self.tier = tier

    def describe(self):
        return f"{self.name} joined ({self.tier.name()})"


class Playlist:
    def __init__(self, name, owner, tracks):
        self.name = name
        self.owner = owner
        self.collaborators = set()
        self.tracks = list(tracks)

    def can_edit(self, u):
        return u is self.owner or u in self.collaborators

    def share(self, u):
        self.collaborators.add(u)

    def add(self, t):
        self.tracks.append(t)
        return len(self.tracks)


class PlayOrder(ABC):
    @abstractmethod
    def arrange(self, tracks, first): ...


class SequentialOrder(PlayOrder):
    def arrange(self, tracks, first):
        return list(tracks)


class ShuffledOrder(PlayOrder):
    def __init__(self, seed):
        self.seed = seed

    def arrange(self, tracks, first):
        """Fisher-Yates with a tiny seeded generator, so a given seed always gives the same order."""
        rest = [x for x in tracks if x is not first]
        for i in range(len(rest) - 1, 0, -1):
            self.seed = js_mod(self.seed * 7 + 3, 11)
            j = js_mod(self.seed, i + 1)
            rest[i], rest[j] = rest[j], rest[i]
        return [first, *rest]


class PlayCounter:
    def __init__(self):
        self.counts = {}

    def record(self, track, listened):
        if listened is not None and listened < COUNTED_AFTER_SECS:
            return False
        self.counts[track] = self.counts.get(track, 0) + 1
        return True

    def report(self, catalogue):
        return f"plays: {', '.join(f'{x.id} {self.counts.get(x, 0)}' for x in catalogue)}"


class Player:
    def __init__(self, user, counter):
        self.user = user
        self.counter = counter
        self.order = []
        self.pos = 0
        self.current = None
        self.context_name = ""
        self.queue = []
        self.repeat = "off"
        self.skips_used = 0
        self.since_ad = 0

    def play(self, p):
        if not p.tracks:
            return f"refused: {p.name} is empty"
        # Playing takes a snapshot of the playlist; later edits apply to the next play.
        self.order = SequentialOrder().arrange(p.tracks, p.tracks[0])
        self.pos = 0
        self.context_name = p.name
        self.current = self.order[0] if self.order else None
        self.skips_used = 0
        return f"{self.user.name}: now playing {self.playing().label()}"

    def enqueue(self, t):
        self.queue.append(t)
        return f"{self.user.name} queued {t.id} ({len(self.queue)} in queue)"

    def end(self):
        cur = self.current
        if cur is None:
            return f"refused: {self.user.name} is not playing anything"
        counted = self.counter.record(cur, None)
        return f"{self.user.name}: {cur.id} played{self.advance(True, counted)}"

    def skip(self, listened):
        cur = self.current
        if cur is None:
            return f"refused: {self.user.name} is not playing anything"
        if not is_int(listened) or listened < 0 or listened > cur.secs:
            raise ValueError("Invalid listen time")
        plan = self.user.tier.plan()
        if plan is not None and not plan.take_skip():
            return f"refused: {self.user.name} has no skips left (family {plan.name}: {SHARED_SKIPS} shared)"
        limit = self.user.tier.skips_per_session()
        if limit is not None and self.skips_used >= limit:
            return f"refused: {self.user.name} has no skips left ({self.user.tier.name()} tier: {limit} per session)"
        self.skips_used += 1
        counted = self.counter.record(cur, listened)
        status = "counted" if counted else "not counted"
        return f"{self.user.name}: skipped {cur.id} after {listened} s ({status}){self.advance(False, counted)}"

    def set_repeat(self, mode):
        self.repeat = mode
        return f"{self.user.name}: repeat {mode}"

    def shuffle(self, seed):
        cur = self.current
        if cur is None:
            return f"refused: {self.user.name} is not playing anything"
        self.order = ShuffledOrder(seed).arrange(self.order, cur)
        self.pos = 0
        return f"{self.user.name}: shuffle on (seed {seed}), up next {', '.join(x.id for x in self.order[1:])}"

    def advance(self, natural, counted):
        """Next track: repeat-one (natural end only), then the user's queue, then the context, wrapping on repeat-all."""
        nxt = None
        if natural and self.repeat == "one":
            nxt = self.current
        elif self.queue:
            nxt = self.queue.pop(0)
        elif self.pos + 1 < len(self.order):
            self.pos += 1
            nxt = self.order[self.pos]
        elif self.repeat == "all":
            self.pos = 0
            nxt = self.order[0] if self.order else None
        self.current = nxt
        if nxt is None:
            return f"; end of {self.context_name}"
        every = self.user.tier.ad_every()
        ad = ""
        if counted and every is not None:
            self.since_ad += 1
            if self.since_ad >= every:
                self.since_ad = 0
                ad = "; ad break"
        return f"{ad}; now playing {nxt.label()}"

    def playing(self):
        if self.current is None:
            raise ValueError("Nothing playing")
        return self.current


class StreamingService:
    def __init__(self):
        self.tracks = {}
        self.users = {}
        self.playlists = {}
        self.players = {}
        self.counter = PlayCounter()
        self.plans = {}

    def add_track(self, id, title, artist, secs):
        if not is_int(secs) or secs < 1:
            raise ValueError("Track length must be positive")
        tr = Track(id, title, artist, secs)
        self.tracks[id] = tr
        return f'track {id} "{title}" by {artist} ({tr.length()})'

    def add_user(self, name, tier, plan):
        if tier == "family":
            if plan is None:
                raise ValueError("A family user needs a plan")
            self.plans[plan] = FamilyPlan(plan)
            t = FamilyTier(self.plans[plan])
        else:
            t = FreeTier() if tier == "free" else PremiumTier()
        u = User(name, t)
        self.users[name] = u
        return u.describe()

    def create_playlist(self, user, name, ids):
        u = self.user(user)
        if name in self.playlists:
            return f"refused: playlist {name} exists"
        self.playlists[name] = Playlist(name, u, [self.track(id) for id in ids])
        return f"{user} created {name} ({len(ids)} tracks)"

    def share(self, owner, name, other):
        o = self.user(owner)
        p = self.playlist(name)
        if p.owner is not o:
            return f"refused: only {p.owner.name} can share {name}"
        p.share(self.user(other))
        return f"{owner} shared {name} with {other}"

    def add(self, user, name, track_id):
        u = self.user(user)
        p = self.playlist(name)
        tr = self.track(track_id)
        if not p.can_edit(u):
            return f"refused: {user} cannot edit {name}"
        return f"{user} added {track_id} to {name} ({p.add(tr)} tracks)"

    def player(self, user):
        u = self.user(user)
        p = self.players.get(u)
        if p is None:
            p = Player(u, self.counter)
            self.players[u] = p
        return p

    def playlist(self, name):
        p = self.playlists.get(name)
        if p is None:
            raise ValueError(f"Unknown playlist {name}")
        return p

    def track(self, id):
        tr = self.tracks.get(id)
        if tr is None:
            raise ValueError(f"Unknown track {id}")
        return tr

    def plays(self):
        return self.counter.report(list(self.tracks.values()))

    def user(self, name):
        u = self.users.get(name)
        if u is None:
            raise ValueError(f"Unknown user {name}")
        return u


def simulate(script):
    s = StreamingService()
    out = []
    for o in script:
        op = o["op"]
        if op == "track":
            out.append(s.add_track(o["id"], o["title"], o["artist"], o.get("secs")))
        elif op == "user":
            out.append(s.add_user(o["name"], o.get("tier"), o.get("plan")))
        elif op == "playlist":
            out.append(s.create_playlist(o["user"], o["name"], o["tracks"]))
        elif op == "share":
            out.append(s.share(o["owner"], o["playlist"], o["with"]))
        elif op == "add":
            out.append(s.add(o["user"], o["playlist"], o["track"]))
        elif op == "play":
            player = s.player(o["user"])
            out.append(player.play(s.playlist(o["playlist"])))
        elif op == "queue":
            player = s.player(o["user"])
            out.append(player.enqueue(s.track(o["track"])))
        elif op == "end":
            out.append(s.player(o["user"]).end())
        elif op == "skip":
            out.append(s.player(o["user"]).skip(o.get("listened")))
        elif op == "repeat":
            out.append(s.player(o["user"]).set_repeat(o.get("mode")))
        elif op == "shuffle":
            out.append(s.player(o["user"]).shuffle(o.get("seed")))
        elif op == "plays":
            out.append(s.plays())
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
