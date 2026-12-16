# Planted bug: a wide on a free hit uses the free hit up, so the next legal ball can be bowled or caught.
# CricInfo (lld-44): the reference design in Python.
# Ball holds every scoring rule for one delivery; commentary and partnerships observe each ball.
from abc import ABC, abstractmethod
from dataclasses import dataclass


def is_int(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and float(n).is_integer()


def overs_text(balls):
    return str(balls // 6) if balls % 6 == 0 else f"{balls // 6}.{balls % 6}"


def runs_text(n):
    return "no run" if n == 0 else "1 run" if n == 1 else "FOUR" if n == 4 else "SIX" if n == 6 else f"{n} runs"


class Ball:
    def __init__(self, runs, extra, out):
        self.runs = runs
        self.extra = extra
        self.out = out

    def legal(self):
        return self.extra is None

    def total(self):
        return self.runs + (0 if self.extra is None else 1)

    def batter_runs(self):
        return 0 if self.extra == "wide" else self.runs

    def faced(self):
        return self.extra != "wide"

    def bowler_wicket(self):
        return self.out in ("bowled", "caught")


class Team:
    def __init__(self, name, players):
        self.name = name
        self.players = players

    def has(self, player):
        return player in self.players


class Batter:
    def __init__(self, name):
        self.name = name
        self.runs = 0
        self.balls = 0
        self.out = None

    def face(self, b):
        if b.faced():
            self.balls += 1
        self.runs += b.batter_runs()

    def card(self):
        return f"{self.name} {self.runs}{'*' if self.out is None else ''} ({self.balls})"


class Bowler:
    def __init__(self, name):
        self.name = name
        self.balls = 0
        self.runs = 0
        self.wickets = 0

    def bowl(self, b):
        if b.legal():
            self.balls += 1
        self.runs += b.total()
        if b.bowler_wicket():
            self.wickets += 1

    def figures(self):
        return f"{self.name} {overs_text(self.balls)}-{self.runs}-{self.wickets}"


@dataclass
class BallEvent:
    label: str
    bowler: str
    batter: Batter
    ball: Ball


class BallListener(ABC):
    @abstractmethod
    def on_ball(self, e): ...


class Commentary(BallListener):
    def on_ball(self, e):
        b = e.ball
        parts = []
        if b.extra == "wide":
            parts.append(f"wide +{b.total()}")
        else:
            if b.extra == "noball":
                parts.append("no-ball +1")
            if b.runs > 0 or (b.out is None and b.extra is None):
                parts.append(runs_text(b.runs))
        if b.out is not None:
            parts.append(f"OUT {b.out} ({e.batter.name} {e.batter.runs} off {e.batter.balls})")
        return f"{e.label} {e.bowler} to {e.batter.name}: {', '.join(parts)}"


class PartnershipTracker(BallListener):
    def __init__(self):
        self.runs = 0

    def on_ball(self, e):
        self.runs += e.ball.total()
        if e.ball.out is None:
            return ""
        ended = self.runs
        self.runs = 0
        return f"; partnership {ended}"


class Innings:
    def __init__(self, batting, bowling, max_overs, target):
        self.batting = batting
        self.bowling = bowling
        self.max_overs = max_overs
        self.target = target
        self.batters = [Batter(p) for p in batting.players[:2]]
        self.striker = 0
        self.non_striker = 1
        self.bowlers = {}
        self.current = None
        self.last_over = None
        self.listeners = [Commentary(), PartnershipTracker()]
        self.legal = 0
        self.runs = 0
        self.wickets = 0
        self.extras = 0
        self.free_hit = False

    def set_bowler(self, name):
        if not self.bowling.has(name):
            raise ValueError(f"{name} is not in the fielding side")
        if self.current is not None:
            return f"refused: {self.current.name} is bowling this over"
        # Laws of cricket: nobody bowls two overs in a row.
        if self.last_over == name:
            return f"refused: {name} bowled the last over"
        b = self.bowlers.get(name)
        if b is None:
            b = Bowler(name)
            self.bowlers[name] = b
        self.current = b
        return f"{name} to bowl over {self.legal // 6 + 1}"

    def deliver(self, ball):
        bowler = self.current
        if bowler is None:
            return f"refused: choose a bowler for over {self.legal // 6 + 1}"
        if ball.extra is not None and ball.out is not None and ball.out != "runout":
            return f"refused: a {'wide' if ball.extra == 'wide' else 'no-ball'} can only end in a run out"
        if self.free_hit and ball.out in ("bowled", "caught"):
            return f"refused: free hit, the batter cannot be {ball.out}"
        # A no-ball makes the next delivery a free hit; a wide keeps it; a legal ball uses it up.
        if ball.extra == "noball":
            self.free_hit = True
        else:
            self.free_hit = False
        label = f"{self.legal // 6}.{self.legal % 6 + 1}"
        batter = self.at(self.striker)
        batter.face(ball)
        bowler.bowl(ball)
        self.runs += ball.total()
        self.extras += ball.total() - ball.batter_runs()
        if ball.legal():
            self.legal += 1
        if ball.out is not None:
            batter.out = ball.out
            self.wickets += 1
        event = BallEvent(label, bowler.name, batter, ball)
        line = "".join(l.on_ball(event) for l in self.listeners)
        if self.done():
            return line
        if ball.out is not None:
            if len(self.batters) >= len(self.batting.players):
                raise ValueError("No batter left")
            self.batters.append(Batter(self.batting.players[len(self.batters)]))
            self.striker = len(self.batters) - 1
        if ball.runs % 2 == 1:
            self.swap()
        # End of over: the batters stay where they are, so the other one faces the next over.
        if ball.legal() and self.legal % 6 == 0:
            self.swap()
            self.last_over = bowler.name
            self.current = None
            return f"{line}; end of over {self.legal // 6}: {self.score()}"
        return line

    def done(self):
        return (
            self.wickets == len(self.batting.players) - 1
            or self.legal == self.max_overs * 6
            or (self.target is not None and self.runs >= self.target)
        )

    def score(self):
        return f"{self.batting.name} {self.runs}/{self.wickets} ({overs_text(self.legal)} ov)"

    def card(self):
        batters = ", ".join(b.card() for b in self.batters)
        bowlers = ", ".join(b.figures() for b in self.bowlers.values())
        return f"{self.score()}: {batters}, extras {self.extras} | {bowlers}"

    def swap(self):
        self.striker, self.non_striker = self.non_striker, self.striker

    def at(self, i):
        if i < 0 or i >= len(self.batters):
            raise ValueError("No batter")
        return self.batters[i]


class Match:
    def __init__(self, home, away, overs):
        self.home = home
        self.away = away
        self.overs = overs
        self.innings = []
        self.result = None
        if not is_int(overs) or overs < 1 or overs > 50:
            raise ValueError("Overs must be 1–50")
        if len(home.players) < 2 or len(away.players) < 2:
            raise ValueError("Each team needs at least two players")
        if len(set(home.players) | set(away.players)) != len(home.players) + len(away.players):
            raise ValueError("Player names must be unique")
        self.innings.append(Innings(home, away, overs, None))

    def describe(self):
        return f"{self.home.name} vs {self.away.name}, {self.overs} over{'' if self.overs == 1 else 's'} a side; {self.home.name} bat first"

    def bowler(self, name):
        if self.result is not None:
            return "refused: match over"
        return self.now().set_bowler(name)

    def ball(self, b):
        if self.result is not None:
            return "refused: match over"
        inn = self.now()
        line = inn.deliver(b)
        if line.startswith("refused") or not inn.done():
            return line
        if len(self.innings) == 1:
            target = inn.runs + 1
            self.innings.append(Innings(self.away, self.home, self.overs, target))
            return f"{line}; innings over: {inn.score()}; {self.away.name} need {target} from {self.overs * 6} balls"
        self.result = self.decide(inn)
        return f"{line}; innings over: {inn.score()}; {self.result}"

    def score(self):
        inn = self.now()
        if self.result is not None:
            tail = f" — {self.result}"
        elif inn.target is not None:
            tail = f"; need {inn.target - inn.runs} from {self.overs * 6 - inn.legal} balls"
        else:
            tail = ""
        return f"{' | '.join(i.score() for i in self.innings)}{tail}"

    def card(self, n):
        if not is_int(n) or n < 1 or n > len(self.innings):
            raise ValueError(f"No innings {n}")
        return self.innings[int(n) - 1].card()

    def decide(self, chase):
        """The chasing side wins by wickets in hand; the side batting first wins by the run margin."""
        target = chase.target if chase.target is not None else 0
        if chase.runs >= target:
            left = len(chase.batting.players) - 1 - chase.wickets
            return f"{chase.batting.name} won by {left} wicket{'' if left == 1 else 's'}"
        if chase.runs == target - 1:
            return "match tied"
        margin = target - 1 - chase.runs
        return f"{chase.bowling.name} won by {margin} run{'' if margin == 1 else 's'}"

    def now(self):
        if not self.innings:
            raise ValueError("No innings")
        return self.innings[-1]


def simulate(script):
    m = None
    out = []

    def need():
        if m is None:
            raise ValueError("Start a match first")
        return m

    for o in script:
        op = o["op"]
        if op == "start":
            home, away = o["home"], o["away"]
            m = Match(Team(home["name"], home["players"]), Team(away["name"], away["players"]), o.get("overs"))
            out.append(m.describe())
        elif op == "bowler":
            out.append(need().bowler(o["name"]))
        elif op == "ball":
            runs = o.get("runs")
            if not is_int(runs) or runs < 0 or runs > 6:
                raise ValueError("Runs must be 0–6")
            out.append(need().ball(Ball(runs, o.get("extra"), o.get("out"))))
        elif op == "score":
            out.append(need().score())
        elif op == "card":
            out.append(need().card(o.get("innings")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
