# Planted bug: the close-friends audience lets every friend see the post, ignoring the author's close-friends list.
# Social Network like Facebook (lld-43): the reference design in Python.
# Visibility is decided at read time: the author always sees, a block hides both ways, then the audience decides.
from abc import ABC, abstractmethod
from dataclasses import dataclass


def is_int(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and float(n).is_integer()


def plural(n, word):
    return f"{n} {word}{'' if n == 1 else 's'}"


class User:
    def __init__(self, name):
        self.name = name
        self.blocked = set()
        self.close_friends = set()

    def block(self, other):
        self.blocked.add(other)

    def blocks(self, other):
        return other in self.blocked


class FriendGraph:
    def __init__(self):
        self.friends = {}
        self.pending = set()

    def add(self, user):
        self.friends[user] = set()

    def are_friends(self, a, b):
        return b in self.friends.get(a, ())

    def has_pending(self, frm, to):
        return (frm, to) in self.pending

    def request(self, frm, to):
        self.pending.add((frm, to))

    def accept(self, user, frm):
        """Accepting consumes the request; friendship is stored in both directions."""
        if (frm, user) not in self.pending:
            return False
        self.pending.discard((frm, user))
        if user in self.friends:
            self.friends[user].add(frm)
        if frm in self.friends:
            self.friends[frm].add(user)
        return True

    def remove(self, a, b):
        self.pending.discard((a, b))
        self.pending.discard((b, a))
        had = a in self.friends and b in self.friends[a]
        if a in self.friends:
            self.friends[a].discard(b)
        if b in self.friends:
            self.friends[b].discard(a)
        return had


class Audience(ABC):
    @abstractmethod
    def allows(self, viewer, author, graph): ...

    @abstractmethod
    def label(self): ...


class PublicAudience(Audience):
    def allows(self, viewer, author, graph):
        return True

    def label(self):
        return "public"


class FriendsAudience(Audience):
    def allows(self, viewer, author, graph):
        return graph.are_friends(viewer.name, author.name)

    def label(self):
        return "friends only"


class CloseFriendsAudience(Audience):
    def allows(self, viewer, author, graph):
        return graph.are_friends(viewer.name, author.name)

    def label(self):
        return "close friends"


class OnlyMeAudience(Audience):
    def allows(self, viewer, author, graph):
        return False

    def label(self):
        return "only me"


@dataclass
class Comment:
    author: User
    text: str

    def hidden_from(self, viewer):
        return viewer.blocks(self.author.name) or self.author.blocks(viewer.name)


class Post:
    def __init__(self, id, seq, author, text, at, audience):
        self.id = id
        self.seq = seq
        self.author = author
        self.text = text
        self.at = at
        self.audience = audience
        self.likes = set()
        self.comments = []

    def like(self, user):
        if user in self.likes:
            return None
        self.likes.add(user)
        return len(self.likes)

    def add_comment(self, c):
        self.comments.append(c)
        return len(self.comments)

    def short(self, with_author):
        who = f" {self.author.name}" if with_author else ""
        return f'{self.id}{who} "{self.text}"'


class FeedRanking(ABC):
    @abstractmethod
    def rank(self, posts): ...


class ChronologicalFeed(FeedRanking):
    def rank(self, posts):
        return sorted(posts, key=lambda p: (-p.at, -p.seq))


class SocialNetwork:
    def __init__(self):
        self.users = {}
        self.graph = FriendGraph()
        self.posts = {}
        self.ranking = ChronologicalFeed()

    def join(self, name):
        if name in self.users:
            return f"refused: {name} already exists"
        self.users[name] = User(name)
        self.graph.add(name)
        return f"{name} joined"

    def request(self, frm, to):
        a = self.user(frm)
        b = self.user(to)
        if frm == to:
            return "refused: cannot befriend yourself"
        if a.blocks(to) or b.blocks(frm):
            return f"refused: {frm} cannot reach {to}"
        if self.graph.are_friends(frm, to):
            return f"refused: {frm} and {to} are already friends"
        if self.graph.has_pending(frm, to):
            return f"refused: request {frm} → {to} already pending"
        # Crossed requests: if the other person already asked, asking back is the same as accepting.
        if self.graph.accept(frm, to):
            return f"{frm} → {to}: {to} had already asked; now friends"
        self.graph.request(frm, to)
        return f"{frm} → {to}: friend request sent"

    def accept(self, user, frm):
        self.user(user)
        self.user(frm)
        if self.graph.accept(user, frm):
            return f"{user} accepted {frm}; now friends"
        return f"refused: no request from {frm} to {user}"

    def unfriend(self, user, other):
        self.user(user)
        self.user(other)
        if self.graph.remove(user, other):
            return f"{user} and {other} are no longer friends"
        return f"refused: {user} and {other} are not friends"

    def add_close_friend(self, user, friend):
        u = self.user(user)
        self.user(friend)
        if not self.graph.are_friends(user, friend):
            return f"refused: {friend} is not a friend of {user}"
        u.close_friends.add(friend)
        return f"{user} added {friend} to close friends"

    def block(self, user, other):
        u = self.user(user)
        self.user(other)
        if u.blocks(other):
            return f"refused: {user} already blocked {other}"
        u.block(other)
        removed = "; friendship removed" if self.graph.remove(user, other) else ""
        return f"{user} blocked {other}{removed}"

    def post(self, user, text, audience, at):
        u = self.user(user)
        if not is_int(at) or at < 0:
            raise ValueError("Invalid time")
        if audience == "public":
            policy = PublicAudience()
        elif audience == "friends":
            policy = FriendsAudience()
        elif audience == "close":
            policy = CloseFriendsAudience()
        else:
            policy = OnlyMeAudience()
        seq = len(self.posts) + 1
        p = Post(f"p{seq}", seq, u, text, at, policy)
        self.posts[p.id] = p
        return f"{p.id} by {user} ({policy.label()})"

    def like(self, user, post_id):
        u = self.user(user)
        p = self.post_by_id(post_id)
        if not self.can_see(u, p):
            return f"refused: {user} cannot see {post_id}"
        n = p.like(user)
        if n is None:
            return f"refused: {user} already liked {post_id}"
        return f"{user} liked {post_id} ({plural(n, 'like')})"

    def comment(self, user, post_id, text):
        u = self.user(user)
        p = self.post_by_id(post_id)
        if not self.can_see(u, p):
            return f"refused: {user} cannot see {post_id}"
        return f"{user} commented on {post_id} ({plural(p.add_comment(Comment(u, text)), 'comment')})"

    def comments(self, viewer, post_id):
        v = self.user(viewer)
        p = self.post_by_id(post_id)
        if not self.can_see(v, p):
            return f"refused: {viewer} cannot see {post_id}"
        shown = [c for c in p.comments if not c.hidden_from(v)]
        body = "none" if not shown else ", ".join(f'{c.author.name} "{c.text}"' for c in shown)
        return f"{post_id} comments for {viewer}: {body}"

    def profile(self, viewer, user):
        v = self.user(viewer)
        u = self.user(user)
        visible = self.ranking.rank([p for p in self.posts.values() if p.author is u and self.can_see(v, p)])
        body = "nothing visible" if not visible else ", ".join(p.short(False) for p in visible)
        return f"{user} as seen by {viewer}: {body}"

    def feed(self, user, limit):
        v = self.user(user)
        if not is_int(limit) or limit < 1:
            raise ValueError("Invalid limit")
        candidates = [
            p
            for p in self.posts.values()
            if (p.author is v or self.graph.are_friends(user, p.author.name)) and self.can_see(v, p)
        ]
        top = self.ranking.rank(candidates)[: int(limit)]
        body = "empty" if not top else ", ".join(p.short(True) for p in top)
        return f"feed for {user}: {body}"

    def can_see(self, viewer, p):
        if viewer is p.author:
            return True
        if viewer.blocks(p.author.name) or p.author.blocks(viewer.name):
            return False
        return p.audience.allows(viewer, p.author, self.graph)

    def user(self, name):
        u = self.users.get(name)
        if u is None:
            raise ValueError(f"Unknown user {name}")
        return u

    def post_by_id(self, id):
        p = self.posts.get(id)
        if p is None:
            raise ValueError(f"Unknown post {id}")
        return p


def simulate(script):
    n = SocialNetwork()
    out = []
    for o in script:
        op = o["op"]
        if op == "join":
            out.append(n.join(o["user"]))
        elif op == "request":
            out.append(n.request(o["from"], o["to"]))
        elif op == "accept":
            out.append(n.accept(o["user"], o["from"]))
        elif op == "unfriend":
            out.append(n.unfriend(o["user"], o["other"]))
        elif op == "close":
            out.append(n.add_close_friend(o["user"], o["friend"]))
        elif op == "block":
            out.append(n.block(o["user"], o["other"]))
        elif op == "post":
            out.append(n.post(o["user"], o["text"], o.get("audience"), o.get("at")))
        elif op == "like":
            out.append(n.like(o["user"], o["post"]))
        elif op == "comment":
            out.append(n.comment(o["user"], o["post"], o["text"]))
        elif op == "comments":
            out.append(n.comments(o["viewer"], o["post"]))
        elif op == "profile":
            out.append(n.profile(o["viewer"], o["user"]))
        elif op == "feed":
            out.append(n.feed(o["user"], o.get("limit")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
