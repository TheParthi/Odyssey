# Planted bug: in gravity mode the bot still considers every free cell, so it can place a piece in mid-air.
# Tic Tac Toe Game (lld-41): the reference design in Python.
# An n x n board with k in a row to win; moves are commands that can undo themselves; bots use a strategy.
from abc import ABC, abstractmethod


def is_int(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and float(n).is_integer()


class Board:
    def __init__(self, n):
        self.n = n
        self.cells = [[None] * n for _ in range(n)]

    def at(self, r, c):
        return self.cells[r][c] if self.inside(r, c) else None

    def inside(self, r, c):
        return r >= 0 and c >= 0 and r < self.n and c < self.n

    def set(self, r, c, mark):
        if self.inside(r, c):
            self.cells[r][c] = mark

    def wins(self, r, c, mark, k):
        """Only lines through the last move can have just become a win: check 4 directions from it."""
        for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
            count = 1
            for s in (1, -1):
                i = 1
                while self.inside(r + s * dr * i, c + s * dc * i) and self.at(r + s * dr * i, c + s * dc * i) == mark:
                    count += 1
                    i += 1
            if count >= k:
                return True
        return False

    def free(self):
        return [(r, c) for r in range(self.n) for c in range(self.n) if self.at(r, c) is None]

    def render(self):
        return "/".join("".join("." if x is None else x for x in row) for row in self.cells)


class Move:
    """Command: a move knows how to undo itself."""

    def __init__(self, player, row, col):
        self.player = player
        self.row = row
        self.col = col

    def apply(self, b):
        b.set(self.row, self.col, self.player.mark)

    def undo(self, b):
        b.set(self.row, self.col, None)


class Placement(ABC):
    """Which cell a chosen (row, col) becomes, and which cells can be played at all."""

    label = ""

    @abstractmethod
    def place(self, board, row, col): ...

    @abstractmethod
    def playable(self, board): ...


class FreePlacement(Placement):
    def place(self, board, row, col):
        return (row, col)

    def playable(self, board):
        return board.free()


class GravityPlacement(Placement):
    label = " (gravity)"

    def place(self, board, row, col):
        """The piece falls to the lowest free row of its column; None when the column is full."""
        if not board.inside(0, col):
            return (row, col)
        for r in range(board.n - 1, -1, -1):
            if board.at(r, col) is None:
                return (r, col)
        return None

    def playable(self, board):
        return board.free()
        out = []
        for c in range(board.n):
            cell = self.place(board, 0, c)
            if cell is not None:
                out.append(cell)
        return sorted(out)


class BotStrategy(ABC):
    @abstractmethod
    def choose(self, board, me, others, k, cells): ...


class RuleBot(BotStrategy):
    """Chooses a cell for a computer player, with a short reason."""

    def choose(self, board, me, others, k, cells):
        free = cells

        def try_mark(mark):
            for r, c in free:
                board.set(r, c, mark)
                w = board.wins(r, c, mark, k)
                board.set(r, c, None)
                if w:
                    return (r, c)
            return None

        # Priority: win now, else stop an opponent winning next, else the centre, else the first free cell.
        win = try_mark(me.mark)
        if win is not None:
            return (win[0], win[1], "win")
        for o in others:
            block = try_mark(o.mark)
            if block is not None:
                return (block[0], block[1], "block")
        mid = board.n // 2
        if (mid, mid) in free:
            return (mid, mid, "centre")
        if not free:
            raise ValueError("No free cell")
        return (free[0][0], free[0][1], "first free")


class Player:
    def __init__(self, name, mark, strategy):
        self.name = name
        self.mark = mark
        self.strategy = strategy


class Game:
    def __init__(self, n, k, players, placement):
        self.k = k
        self.placement: Placement = placement
        self.players = players
        self.history = []
        self.turn = 0
        self.result = None
        if not is_int(n) or n < 3 or not is_int(k) or k < 3 or k > n:
            raise ValueError("Need n ≥ 3 and 3 ≤ k ≤ n")
        if len(players) < 2 or len({p.mark for p in players}) != len(players):
            raise ValueError("Need at least two players with different marks")
        self.board = Board(n)

    def current(self):
        return self.players[self.turn % len(self.players)]

    def describe(self):
        vs = " vs ".join(f"{p.name} ({p.mark})" for p in self.players)
        return f"{self.board.n}×{self.board.n}, {self.k} in a row{self.placement.label}: {vs}; {self.current().name} to move"

    def move(self, row, col):
        if self.current().strategy is not None:
            return f"refused: it is {self.current().name}'s turn (a bot)"
        cell = self.placement.place(self.board, row, col)
        if cell is None:
            return "refused: game over" if self.result is not None else f"refused: column {col} is full"
        return self.play(cell[0], cell[1], "")

    def bot(self):
        me = self.current()
        if me.strategy is None:
            return f"refused: {me.name} is not a bot"
        if self.result is not None:
            return "refused: game over"
        r, c, why = me.strategy.choose(self.board, me, [p for p in self.players if p is not me], self.k, self.placement.playable(self.board))
        return self.play(r, c, f" [{why}]")

    def undo(self):
        if not self.history:
            return "refused: nothing to undo"
        last = self.history.pop()
        last.undo(self.board)
        self.turn -= 1
        self.result = None
        return f"undo {last.player.name}'s {last.player.mark} at ({last.row},{last.col}); {self.current().name} to move"

    def render(self):
        return self.board.render()

    def play(self, row, col, why):
        if not self.board.inside(row, col):
            raise ValueError(f"({row},{col}) is off the board")
        if self.result is not None:
            return "refused: game over"
        if self.board.at(row, col) is not None:
            return f"refused: ({row},{col}) is taken"
        p = self.current()
        m = Move(p, row, col)
        m.apply(self.board)
        self.history.append(m)
        self.turn += 1
        head = f"{p.name} {p.mark} at ({row},{col}){why}"
        if self.board.wins(row, col, p.mark, self.k):
            self.result = f"{p.name} wins"
        elif not self.board.free():
            self.result = "draw"
        tail = self.result if self.result is not None else f"{self.current().name} to move"
        return f"{head}; {tail}"


def simulate(script):
    g = None
    out = []
    bot = RuleBot()

    def need():
        if g is None:
            raise ValueError("Start a game first")
        return g

    for o in script:
        op = o["op"]
        if op == "start":
            g = Game(o.get("n"), o.get("k"), [Player(p["name"], p["mark"], bot if p.get("bot") else None) for p in o["players"]], GravityPlacement() if o.get("gravity") is True else FreePlacement())
            out.append(g.describe())
        elif op == "move":
            out.append(need().move(o["row"], o["col"]))
        elif op == "bot":
            out.append(need().bot())
        elif op == "undo":
            out.append(need().undo())
        elif op == "board":
            out.append(need().render())
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
