# Planted bug: the voter is charged for downvoting questions too, not only answers.
# Stack Overflow (lld-35): the reference design in Python.
# Questions and answers share voting; a vote change applies (new - old) to the author's reputation.
from abc import ABC, abstractmethod


class User:
    def __init__(self, id):
        self.id = id
        self.rep = 1

    def adjust(self, delta):
        # Reputation never drops below 1.
        self.rep = max(1, self.rep + delta)


class Post(ABC):
    def __init__(self, id, author):
        self.id = id
        self.author = author
        self.votes = {}

    def score(self):
        return sum(self.votes.values())

    @abstractmethod
    def upvote_worth(self): ...


class Question(Post):
    def __init__(self, id, author, title, tags):
        super().__init__(id, author)
        self.title = title
        self.tags = tags
        self.answers = []
        self.accepted = None

    def upvote_worth(self):
        return 5


class Answer(Post):
    def __init__(self, id, author, question_id):
        super().__init__(id, author)
        self.question_id = question_id

    def upvote_worth(self):
        return 10


class StandardRules:
    def __init__(self):
        self.accepted = 15
        self.downvote_needs = 15

    def for_vote(self, post: Post, dir):
        return post.upvote_worth() if dir == 1 else -2 if dir == -1 else 0

    def for_voter(self, post: Post, dir):
        """What a vote costs the voter: a downvote on an answer costs 1; nothing else costs anything."""
        return -1 if dir == -1 else 0


class Forum:
    def __init__(self, rules):
        self.rules = rules
        self.users = {}
        self.posts = {}
        self.questions = []

    def join(self, id):
        if id in self.users:
            raise ValueError(f"Duplicate user {id}")
        self.users[id] = User(id)
        return f"{id} joined (1 rep)"

    def ask(self, id, user_id, title, tags):
        if len(tags) == 0:
            raise ValueError("A question needs at least one tag")
        q = Question(id, self.user(user_id), title, tags)
        self.add(q)
        self.questions.append(q)
        return f"{id} by {user_id}: {title} [{', '.join(tags)}]"

    def answer(self, id, question_id, user_id):
        q = self.question(question_id)
        a = Answer(id, self.user(user_id), question_id)
        self.add(a)
        q.answers.append(a)
        return f"{id} on {question_id} by {user_id}"

    def vote(self, user_id, post_id, dir):
        voter = self.user(user_id)
        post = self.post(post_id)
        if post.author is voter:
            return "refused: cannot vote on your own post"
        old = post.votes.get(user_id, 0)
        if old == dir:
            if dir == 0:
                return f"refused: {user_id} has no vote on {post_id}"
            return f"refused: {user_id} already {'upvoted' if dir == 1 else 'downvoted'} {post_id}"
        if dir == -1 and voter.rep < self.rules.downvote_needs:
            return f"refused: downvoting needs {self.rules.downvote_needs} reputation ({user_id} has {voter.rep})"
        # Changing a vote undoes the old vote's effect and applies the new one.
        post.author.adjust(self.rules.for_vote(post, dir) - self.rules.for_vote(post, old))
        voter.adjust(self.rules.for_voter(post, dir) - self.rules.for_voter(post, old))
        if dir == 0:
            post.votes.pop(user_id, None)
        else:
            post.votes[user_id] = dir
        verb = "upvoted" if dir == 1 else "downvoted" if dir == -1 else "removed vote on"
        return f"{user_id} {verb} {post_id} (score {post.score()}); {post.author.id} rep {post.author.rep}"

    def accept(self, question_id, answer_id, user_id):
        q = self.question(question_id)
        a = next((x for x in q.answers if x.id == answer_id), None)
        if a is None:
            raise ValueError(f"{answer_id} is not an answer to {question_id}")
        if q.author.id != user_id:
            return f"refused: only {q.author.id} can accept on {question_id}"
        if q.accepted is a:
            return f"refused: {answer_id} is already accepted"
        was = q.accepted
        # Self-answers can be accepted but earn nothing.
        if was is not None and was.author is not q.author:
            was.author.adjust(-self.rules.accepted)
        if a.author is not q.author:
            a.author.adjust(self.rules.accepted)
        q.accepted = a
        prev = "" if was is None else f" (was {was.id})"
        old = "" if was is None or was.author is a.author else f", {was.author.id} rep {was.author.rep}"
        return f"{question_id} accepted {answer_id}{prev}; {a.author.id} rep {a.author.rep}{old}"

    def search(self, tag):
        hits = sorted((q for q in self.questions if tag in q.tags), key=lambda q: (-q.score(), q.id))
        if not hits:
            return f"{tag}: no questions"
        parts = [f"{q.id} (score {q.score()}, {len(q.answers)} answer{'' if len(q.answers) == 1 else 's'})" for q in hits]
        return f"{tag}: {', '.join(parts)}"

    def reputation(self, user_id):
        return f"{user_id}: {self.user(user_id).rep}"

    def add(self, p):
        if p.id in self.posts:
            raise ValueError(f"Duplicate post {p.id}")
        self.posts[p.id] = p

    def user(self, id):
        u = self.users.get(id)
        if u is None:
            raise ValueError(f"Unknown user {id}")
        return u

    def post(self, id):
        p = self.posts.get(id)
        if p is None:
            raise ValueError(f"Unknown post {id}")
        return p

    def question(self, id):
        p = self.post(id)
        if not isinstance(p, Question):
            raise ValueError(f"{id} is not a question")
        return p


def simulate(script):
    f = Forum(StandardRules())
    out = []
    for o in script:
        op = o["op"]
        if op == "user":
            out.append(f.join(o["id"]))
        elif op == "ask":
            out.append(f.ask(o["id"], o["user"], o["title"], o["tags"]))
        elif op == "answer":
            out.append(f.answer(o["id"], o["question"], o["user"]))
        elif op == "vote":
            out.append(f.vote(o["user"], o["post"], o["dir"]))
        elif op == "accept":
            out.append(f.accept(o["question"], o["answer"], o["user"]))
        elif op == "search":
            out.append(f.search(o["tag"]))
        elif op == "rep":
            out.append(f.reputation(o["user"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
