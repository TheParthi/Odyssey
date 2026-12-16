// Planted bug: the archbishop checks the bishop diagonal without the clear-path test, so it can jump over pieces diagonally.
// Chess (lld-16): the reference design in C++.
// Each piece knows its own movement; the game adds turns, king safety, mate and stalemate.
#include <cstdlib>
#include <memory>
#include <string>
#include <vector>

#include "odyssey.hpp"

struct Square {
  int x;
  int y;
};

static Square parseSquare(const std::string& s) {
  if (s.size() != 2 || s[0] < 'a' || s[0] > 'h' || s[1] < '1' || s[1] > '8') odyssey::refuse("Bad square \"" + s + "\"");
  return Square{s[0] - 'a', s[1] - '1'};
}
static std::string name(Square s) { return std::string(1, static_cast<char>(97 + s.x)) + std::to_string(s.y + 1); }
static int sign(int v) { return (v > 0) - (v < 0); }

class Board;

class Piece {
 public:
  std::string color;
  std::string letter;
  std::string title;
  Piece(std::string c, std::string l, std::string t) : color(std::move(c)), letter(std::move(l)), title(std::move(t)) {}
  virtual ~Piece() = default;
  // Can this piece move from f to `to` by its own movement rules (ignoring check)? Each subclass answers.
  virtual bool canMove(const Board& b, Square f, Square to) const = 0;
  virtual bool isKing() const { return false; }
  virtual bool isPawn() const { return false; }
};

using PieceRef = std::shared_ptr<Piece>;

class Board {
 public:
  PieceRef at(Square s) const {
    if (s.x < 0 || s.x > 7 || s.y < 0 || s.y > 7) return nullptr;
    return squares[s.x][s.y];
  }
  void put(Square s, PieceRef p) { squares[s.x][s.y] = std::move(p); }
  // Every square strictly between f and to (on a line) is empty.
  bool pathClear(Square f, Square to) const {
    int sx = sign(to.x - f.x), sy = sign(to.y - f.y);
    for (int x = f.x + sx, y = f.y + sy; x != to.x || y != to.y; x += sx, y += sy)
      if (at(Square{x, y}) != nullptr) return false;
    return true;
  }
  std::vector<Square> pieces(const std::string& color) const {
    std::vector<Square> out;
    for (int x = 0; x < 8; x++)
      for (int y = 0; y < 8; y++)
        if (squares[x][y] != nullptr && squares[x][y]->color == color) out.push_back(Square{x, y});
    return out;
  }
  bool attacked(Square s, const std::string& by) const {
    for (Square from : pieces(by))
      if (at(from)->canMove(*this, from, s)) return true;
    return false;
  }
  Square kingOf(const std::string& color) const {
    for (Square s : pieces(color))
      if (at(s)->isKing()) return s;
    odyssey::refuse("No " + color + " king");
  }

 private:
  PieceRef squares[8][8];
};

class Rook : public Piece {
 public:
  explicit Rook(std::string c) : Piece(std::move(c), "R", "rook") {}
  bool canMove(const Board& b, Square f, Square to) const override { return (f.x == to.x || f.y == to.y) && b.pathClear(f, to); }
};
class Bishop : public Piece {
 public:
  explicit Bishop(std::string c) : Piece(std::move(c), "B", "bishop") {}
  bool canMove(const Board& b, Square f, Square to) const override { return std::abs(to.x - f.x) == std::abs(to.y - f.y) && b.pathClear(f, to); }
};
class Queen : public Piece {
 public:
  explicit Queen(std::string c) : Piece(std::move(c), "Q", "queen") {}
  bool canMove(const Board& b, Square f, Square to) const override {
    bool straight = f.x == to.x || f.y == to.y;
    bool diagonal = std::abs(to.x - f.x) == std::abs(to.y - f.y);
    return (straight || diagonal) && b.pathClear(f, to);
  }
};
class Knight : public Piece {
 public:
  explicit Knight(std::string c) : Piece(std::move(c), "N", "knight") {}
  bool canMove(const Board&, Square f, Square to) const override {
    int dx = std::abs(to.x - f.x), dy = std::abs(to.y - f.y);
    return (dx == 1 && dy == 2) || (dx == 2 && dy == 1);
  }
};
// A variant piece: moves as a bishop or as a knight.
class Archbishop : public Piece {
 public:
  explicit Archbishop(std::string c) : Piece(std::move(c), "A", "archbishop") {}
  bool canMove(const Board& b, Square f, Square to) const override { return std::abs(to.x - f.x) == std::abs(to.y - f.y) || Knight(color).canMove(b, f, to); }
};
class King : public Piece {
 public:
  explicit King(std::string c) : Piece(std::move(c), "K", "king") {}
  bool canMove(const Board&, Square f, Square to) const override {
    int dx = std::abs(to.x - f.x), dy = std::abs(to.y - f.y);
    return (dx > dy ? dx : dy) == 1;
  }
  bool isKing() const override { return true; }
};
class Pawn : public Piece {
 public:
  explicit Pawn(std::string c) : Piece(std::move(c), "", "pawn") {}
  bool canMove(const Board& b, Square f, Square to) const override {
    int dir = color == "white" ? 1 : -1;
    int start = color == "white" ? 1 : 6;
    int dx = to.x - f.x, dy = to.y - f.y;
    PieceRef target = b.at(to);
    // Straight moves need empty squares; diagonal moves need an enemy to capture.
    if (dx == 0 && dy == dir) return target == nullptr;
    if (dx == 0 && dy == 2 * dir && f.y == start) return target == nullptr && b.at(Square{f.x, f.y + dir}) == nullptr;
    return std::abs(dx) == 1 && dy == dir && target != nullptr && target->color != color;
  }
  bool isPawn() const override { return true; }
};

// The piece for a letter (k q r b n p), or null for an unknown letter.
static PieceRef make(const std::string& kind, const std::string& color) {
  if (kind == "k") return std::make_shared<King>(color);
  if (kind == "q") return std::make_shared<Queen>(color);
  if (kind == "r") return std::make_shared<Rook>(color);
  if (kind == "b") return std::make_shared<Bishop>(color);
  if (kind == "n") return std::make_shared<Knight>(color);
  if (kind == "p") return std::make_shared<Pawn>(color);
  if (kind == "a") return std::make_shared<Archbishop>(color);
  return nullptr;
}

static std::string other(const std::string& c) { return c == "white" ? "black" : "white"; }

class Game {
 public:
  Board board;
  std::string turn;
  bool over = false;

  Game(Board b, std::string t) : board(std::move(b)), turn(std::move(t)) {}

  static Game standard() {
    Board b;
    const std::string back = "rnbqkbnr";
    for (int x = 0; x < 8; x++) {
      std::string kind(1, back[x]);
      b.put(Square{x, 0}, make(kind, "white"));
      b.put(Square{x, 1}, std::make_shared<Pawn>("white"));
      b.put(Square{x, 6}, std::make_shared<Pawn>("black"));
      b.put(Square{x, 7}, make(kind, "black"));
    }
    return Game(b, "white");
  }

  // Why a move is not allowed, or "" if it is legal. The same check generates moves for mate detection.
  std::string problem(Square f, Square to) {
    PieceRef piece = board.at(f);
    if (piece == nullptr) return "no piece on " + name(f);
    if (piece->color != turn) return "it is " + turn + "'s turn";
    PieceRef target = board.at(to);
    if (target != nullptr && target->color == piece->color) return name(to) + " holds your own piece";
    if (!piece->canMove(board, f, to)) return "illegal move for " + piece->title;
    // Try the move, look for check on our own king, then undo it.
    board.put(to, piece);
    board.put(f, nullptr);
    bool exposed = board.attacked(board.kingOf(piece->color), other(piece->color));
    board.put(f, piece);
    board.put(to, target);
    return exposed ? "king would be in check" : "";
  }

  bool hasLegalMove() {
    for (Square from : board.pieces(turn))
      for (int x = 0; x < 8; x++)
        for (int y = 0; y < 8; y++)
          if (problem(from, Square{x, y}).empty()) return true;
    return false;
  }

  std::string move(const std::string& fromName, const std::string& toName) {
    Square f = parseSquare(fromName);
    Square to = parseSquare(toName);
    if (over) return "refused: game over";
    std::string why = problem(f, to);
    if (!why.empty()) return "refused: " + why;
    PieceRef piece = board.at(f);
    bool capture = board.at(to) != nullptr;
    bool promotes = piece->isPawn() && (to.y == 7 || to.y == 0);
    board.put(to, promotes ? std::make_shared<Queen>(piece->color) : piece);
    board.put(f, nullptr);
    std::string mover = turn;
    turn = other(mover);
    bool check = board.attacked(board.kingOf(turn), mover);
    bool canMove = hasLegalMove();
    std::string status;
    if (!canMove) {
      over = true;
      status = check ? " checkmate" : " stalemate";
    } else if (check) status = " check";
    return mover + " " + piece->letter + fromName + (capture ? "x" : "-") + toName + (promotes ? "=Q" : "") + status;
  }
};

static std::string lower(std::string s) {
  for (char& c : s)
    if (c >= 'A' && c <= 'Z') c = static_cast<char>(c - 'A' + 'a');
  return s;
}
static std::string upper(std::string s) {
  for (char& c : s)
    if (c >= 'a' && c <= 'z') c = static_cast<char>(c - 'a' + 'A');
  return s;
}

static Game setup(const odyssey::Op& o, const std::string& turn) {
  const odyssey::Value* raw = o.raw("pieces");
  if (raw == nullptr || raw->kind != odyssey::Value::Object) odyssey::refuse("Field pieces must be an object");
  Board b;
  for (const auto& [sq, value] : raw->fields) {
    std::string code = value.kind == odyssey::Value::Str ? value.s : "";
    PieceRef made = make(lower(code), code == upper(code) ? "white" : "black");
    if (made == nullptr) odyssey::refuse("Unknown piece \"" + code + "\"");
    b.put(parseSquare(sq), made);
  }
  for (const std::string c : {"white", "black"}) {
    int kings = 0;
    for (Square s : b.pieces(c))
      if (b.at(s)->isKing()) kings++;
    if (kings != 1) odyssey::refuse("Position needs one " + c + " king");
  }
  return Game(b, turn);
}

// As in the reference, every op other than 'setup' is treated as a move.
std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  Game game = Game::standard();
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "setup") {
      game = setup(o, o.str("turn"));
      out.push_back("position set, " + o.str("turn") + " to move");
      continue;
    }
    out.push_back(game.move(o.str("from"), o.str("to")));
  }
  return out;
}
