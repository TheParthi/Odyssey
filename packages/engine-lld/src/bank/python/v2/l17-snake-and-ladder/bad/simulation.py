# Planted bug: the game reads the jump's stored end instead of asking it, so a portal leaves the player where they landed.
# Snake and Ladder (lld-17): the reference design in Python.
# The dice is injected (a scripted one here), so every game can be replayed exactly.
import re
from abc import ABC, abstractmethod
from dataclasses import dataclass


def is_whole(x):
    if isinstance(x, bool):
        return False
    if isinstance(x, int):
        return True
    return isinstance(x, float) and x.is_integer()


def js_entries(obj):
    """Object.entries order: integer-like keys ascending first, then the rest in insertion order."""
    index_keys = [k for k in obj if re.fullmatch(r"0|[1-9][0-9]*", k)]
    rest = [k for k in obj if k not in index_keys]
    return [(k, obj[k]) for k in sorted(index_keys, key=int) + rest]


def js_number(s):
    try:
        v = float(s)
    except ValueError:
        return float("nan")
    return int(v) if v.is_integer() else v


class Dice(ABC):
    @abstractmethod
    def roll(self): ...


class ScriptedDice(Dice):
    def __init__(self):
        self.next = None

    def set(self, value):
        if not is_whole(value) or value < 1 or value > 6:
            raise ValueError("Dice shows 1 to 6")
        self.next = int(value)

    def roll(self):
        if self.next is None:
            raise ValueError("No dice value loaded")
        v = self.next
        self.next = None
        return v


@dataclass
class Jump:
    start: int
    end: int
    kind = ""

    def destination(self):
        """Where a player who lands here ends up. A fixed jump goes to its end."""
        return self.end


class Snake(Jump):
    kind = "snake"


class Ladder(Jump):
    kind = "ladder"


class ScriptedSquares:
    """The random source for portals, injected (scripted here) so every game can be replayed exactly."""

    def __init__(self):
        self.next = None

    def set(self, square):
        self.next = square

    def pick(self):
        if self.next is None:
            raise ValueError("No portal value loaded")
        v = self.next
        self.next = None
        return v


class Portal(Jump):
    """A portal sends the player to a square chosen by the random source when they land."""

    kind = "portal"

    def __init__(self, start, size, source):
        super().__init__(start, start)
        self.size = size
        self.source = source

    def destination(self):
        to = self.source.pick()
        if not is_whole(to) or to < 1 or to > self.size:
            raise ValueError(f"Portal square {to} is off the board")
        return int(to)


class Board:
    def __init__(self, size, jumps):
        self.size = size
        self.jumps = {}
        for j in jumps:
            if isinstance(j, Snake) and j.end >= j.start:
                raise ValueError(f"Snake at {j.start} must go down")
            if isinstance(j, Ladder) and j.end <= j.start:
                raise ValueError(f"Ladder at {j.start} must go up")
            if j.start <= 1 or j.start >= size or j.end < 1 or j.end > size:
                raise ValueError(f"Jump {j.start}→{j.end} is off the board")
            if j.start in self.jumps:
                raise ValueError(f"Two jumps start at {j.start}")
            self.jumps[j.start] = j
        # No chains: a jump may not end where another starts, so one move has at most one jump.
        for j in self.jumps.values():
            if not isinstance(j, Portal) and j.end in self.jumps:
                raise ValueError(f"A jump ends at {j.end}, where another starts")

    def jump_at(self, square):
        return self.jumps.get(square)


class Player:
    def __init__(self, name):
        self.name = name
        self.position = 0


class Game:
    def __init__(self, board, players, dice):
        self.board = board
        self.players = players
        self.dice = dice
        self.turn_index = 0
        self.winner = None
        if len(players) < 2:
            raise ValueError("At least two players")

    def play_turn(self):
        if self.winner is not None:
            return "refused: game over"
        p = self.players[self.turn_index % len(self.players)]
        self.turn_index += 1
        rolled = self.dice.roll()
        frm = p.position
        target = frm + rolled
        # Exact finish: overshooting the last square wastes the turn.
        if target > self.board.size:
            return f"{p.name} rolls {rolled}: {frm} stays (needs {self.board.size - frm})"
        p.position = target
        line = f"{p.name} rolls {rolled}: {frm}→{target}"
        jump: Jump | None = self.board.jump_at(target)
        if jump is not None:
            p.position = jump.end
            line += f", {jump.kind} to {p.position}"
        if p.position == self.board.size:
            self.winner = p
            line += " and wins"
        return line


def simulate(script):
    dice = ScriptedDice()
    squares = ScriptedSquares()
    game = None
    out = []
    for o in script:
        op = o["op"]
        if op == "game":
            jumps = [Snake(js_number(s), e) for s, e in js_entries(o["snakes"])]
            jumps += [Ladder(js_number(s), e) for s, e in js_entries(o["ladders"])]
            jumps += [Portal(s, o["size"], squares) for s in o.get("portals") or []]
            game = Game(Board(o["size"], jumps), [Player(n) for n in o["players"]], dice)
            out.append(f"board {o['size']}, {len(o['players'])} players")
        elif op == "roll":
            if game is None:
                raise ValueError("Start a game first")
            dice.set(o["value"])
            if o.get("portalTo") is not None:
                squares.set(o["portalTo"])
            out.append(game.play_turn())
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
