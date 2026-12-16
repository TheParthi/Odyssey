# Planted bug: the archbishop checks the bishop diagonal without the clear-path test, so it can jump over pieces diagonally.
# Chess (lld-16): the reference design in Python.
# Each piece knows its own movement; the game adds turns, king safety, mate and stalemate.
import re
from abc import ABC, abstractmethod


def parse_square(s):
    m = re.fullmatch(r"([a-h])([1-8])", s) if isinstance(s, str) else None
    if m is None:
        raise ValueError(f'Bad square "{s}"')
    return (ord(m.group(1)) - 97, int(m.group(2)) - 1)


def name(s):
    x, y = s
    return f"{chr(97 + x)}{y + 1}"


def sign(n):
    return (n > 0) - (n < 0)


class Piece(ABC):
    letter = ""
    title = ""

    def __init__(self, color):
        self.color = color

    # Can this piece move from -> to by its own movement rules (ignoring check)? Each subclass answers.
    @abstractmethod
    def can_move(self, b, f, to): ...


class Rook(Piece):
    letter = "R"
    title = "rook"

    def can_move(self, b, f, to):
        return (f[0] == to[0] or f[1] == to[1]) and b.path_clear(f, to)


class Bishop(Piece):
    letter = "B"
    title = "bishop"

    def can_move(self, b, f, to):
        return abs(to[0] - f[0]) == abs(to[1] - f[1]) and b.path_clear(f, to)


class Queen(Piece):
    letter = "Q"
    title = "queen"

    def can_move(self, b, f, to):
        straight = f[0] == to[0] or f[1] == to[1]
        diagonal = abs(to[0] - f[0]) == abs(to[1] - f[1])
        return (straight or diagonal) and b.path_clear(f, to)


class Knight(Piece):
    letter = "N"
    title = "knight"

    def can_move(self, b, f, to):
        dx = abs(to[0] - f[0])
        dy = abs(to[1] - f[1])
        return (dx == 1 and dy == 2) or (dx == 2 and dy == 1)


class King(Piece):
    letter = "K"
    title = "king"

    def can_move(self, b, f, to):
        return max(abs(to[0] - f[0]), abs(to[1] - f[1])) == 1


class Pawn(Piece):
    letter = ""
    title = "pawn"

    def can_move(self, b, f, to):
        dir = 1 if self.color == "white" else -1
        start = 1 if self.color == "white" else 6
        dx = to[0] - f[0]
        dy = to[1] - f[1]
        target = b.at(to)
        # Straight moves need empty squares; diagonal moves need an enemy to capture.
        if dx == 0 and dy == dir:
            return target is None
        if dx == 0 and dy == 2 * dir and f[1] == start:
            return target is None and b.at((f[0], f[1] + dir)) is None
        return abs(dx) == 1 and dy == dir and target is not None and target.color != self.color


class Archbishop(Piece):
    """A variant piece: moves as a bishop or as a knight."""

    letter = "A"
    title = "archbishop"

    def can_move(self, b, f, to):
        return abs(to[0] - f[0]) == abs(to[1] - f[1]) or Knight(self.color).can_move(b, f, to)


MAKERS = {"k": King, "q": Queen, "r": Rook, "b": Bishop, "n": Knight, "p": Pawn, "a": Archbishop}


class Board:
    def __init__(self):
        self.squares = {}

    def at(self, s):
        return self.squares.get(name(s))

    def put(self, s, p):
        if p is None:
            self.squares.pop(name(s), None)
        else:
            self.squares[name(s)] = p

    # Every square strictly between from and to (on a line) is empty.
    def path_clear(self, f, to):
        sx = sign(to[0] - f[0])
        sy = sign(to[1] - f[1])
        x, y = f[0] + sx, f[1] + sy
        while x != to[0] or y != to[1]:
            if self.at((x, y)) is not None:
                return False
            x += sx
            y += sy
        return True

    def pieces(self, color):
        return [(parse_square(s), p) for s, p in self.squares.items() if p.color == color]

    def attacked(self, s, by):
        return any(p.can_move(self, frm, s) for frm, p in self.pieces(by))

    def king_of(self, color):
        k = next((sq for sq, p in self.pieces(color) if isinstance(p, King)), None)
        if k is None:
            raise ValueError(f"No {color} king")
        return k


def other(c):
    return "black" if c == "white" else "white"


class Game:
    def __init__(self, board, turn):
        self.board = board
        self.turn = turn
        self.over = False

    @staticmethod
    def standard():
        b = Board()
        back = "rnbqkbnr"
        for x in range(8):
            kind = back[x]
            b.put((x, 0), MAKERS[kind]("white"))
            b.put((x, 1), Pawn("white"))
            b.put((x, 6), Pawn("black"))
            b.put((x, 7), MAKERS[kind]("black"))
        return Game(b, "white")

    # Why a move is not allowed, or None if it is legal. The same check generates moves for mate detection.
    def problem(self, f, to):
        piece: Piece = self.board.at(f)
        if piece is None:
            return f"no piece on {name(f)}"
        if piece.color != self.turn:
            return f"it is {self.turn}'s turn"
        target = self.board.at(to)
        if target is not None and target.color == piece.color:
            return f"{name(to)} holds your own piece"
        if not piece.can_move(self.board, f, to):
            return f"illegal move for {piece.title}"
        # Try the move, look for check on our own king, then undo it.
        self.board.put(to, piece)
        self.board.put(f, None)
        exposed = self.board.attacked(self.board.king_of(piece.color), other(piece.color))
        self.board.put(f, piece)
        self.board.put(to, target)
        return "king would be in check" if exposed else None

    def has_legal_move(self):
        for frm, _ in self.board.pieces(self.turn):
            for x in range(8):
                for y in range(8):
                    if self.problem(frm, (x, y)) is None:
                        return True
        return False

    def move(self, from_name, to_name):
        f = parse_square(from_name)
        to = parse_square(to_name)
        if self.over:
            return "refused: game over"
        why = self.problem(f, to)
        if why is not None:
            return f"refused: {why}"
        piece = self.board.at(f)
        capture = self.board.at(to) is not None
        promotes = isinstance(piece, Pawn) and (to[1] == 7 or to[1] == 0)
        self.board.put(to, Queen(piece.color) if promotes else piece)
        self.board.put(f, None)
        mover = self.turn
        self.turn = other(mover)
        check = self.board.attacked(self.board.king_of(self.turn), mover)
        can_move = self.has_legal_move()
        status = ""
        if not can_move:
            self.over = True
            status = " checkmate" if check else " stalemate"
        elif check:
            status = " check"
        return f"{mover} {piece.letter}{from_name}{'x' if capture else '-'}{to_name}{'=Q' if promotes else ''}{status}"


def setup(pieces, turn):
    b = Board()
    for sq, code in pieces.items():
        make = MAKERS.get(code.lower())
        if make is None:
            raise ValueError(f'Unknown piece "{code}"')
        b.put(parse_square(sq), make("white" if code == code.upper() else "black"))
    for c in ("white", "black"):
        if sum(1 for _, p in b.pieces(c) if isinstance(p, King)) != 1:
            raise ValueError(f"Position needs one {c} king")
    return Game(b, turn)


# As in the reference, every op other than 'setup' is treated as a move.
def simulate(script):
    game = Game.standard()
    out = []
    for o in script:
        if o["op"] == "setup":
            game = setup(o["pieces"], o["turn"])
            out.append(f"position set, {o['turn']} to move")
        else:
            out.append(game.move(o["from"], o["to"]))
    return out
