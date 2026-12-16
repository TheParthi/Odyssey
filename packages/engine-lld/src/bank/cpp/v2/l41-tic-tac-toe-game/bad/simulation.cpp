// Planted bug: in gravity mode the bot still considers every free cell, so it can place a piece in mid-air.
// Tic Tac Toe Game (lld-41): the reference design in C++.
// An n x n board with k in a row to win; moves are commands that can undo themselves; bots use a strategy.
#include <algorithm>
#include <memory>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::string;
using std::to_string;

struct Cell {
  long long r, c;
};

class Board {
 public:
  int n;
  explicit Board(int size) : n(size), cells(size, std::vector<string>(size)), filled(size, std::vector<bool>(size, false)) {}
  bool inside(long long r, long long c) const { return r >= 0 && c >= 0 && r < n && c < n; }
  // An empty string means an empty cell.
  bool empty(long long r, long long c) const { return !inside(r, c) || !filled[r][c]; }
  string at(long long r, long long c) const { return empty(r, c) ? string() : cells[r][c]; }
  void set(long long r, long long c, const string& mark) {
    if (!inside(r, c)) return;
    cells[r][c] = mark;
    filled[r][c] = true;
  }
  void clear(long long r, long long c) {
    if (!inside(r, c)) return;
    cells[r][c].clear();
    filled[r][c] = false;
  }
  // Only lines through the last move can have just become a win: check 4 directions from it.
  bool wins(long long r, long long c, const string& mark, long long k) const {
    const int dirs[4][2] = {{0, 1}, {1, 0}, {1, 1}, {1, -1}};
    for (const auto& d : dirs) {
      long long count = 1;
      for (int s : {1, -1}) {
        for (long long i = 1; inside(r + s * d[0] * i, c + s * d[1] * i) && !empty(r + s * d[0] * i, c + s * d[1] * i) && at(r + s * d[0] * i, c + s * d[1] * i) == mark; i += 1) count += 1;
      }
      if (count >= k) return true;
    }
    return false;
  }
  std::vector<Cell> free() const {
    std::vector<Cell> out;
    for (int r = 0; r < n; r += 1)
      for (int c = 0; c < n; c += 1)
        if (!filled[r][c]) out.push_back(Cell{r, c});
    return out;
  }
  string render() const {
    string b;
    for (int r = 0; r < n; r += 1) {
      if (r > 0) b += '/';
      for (int c = 0; c < n; c += 1) b += filled[r][c] ? cells[r][c] : string(".");
    }
    return b;
  }

 private:
  std::vector<std::vector<string>> cells;
  std::vector<std::vector<bool>> filled;
};

// Placement rules: which cell a chosen (row, col) becomes, and which cells can be played at all.
class Placement {
 public:
  virtual ~Placement() = default;
  // False when the choice cannot be played.
  virtual bool place(const Board& board, long long row, long long col, Cell& out) const = 0;
  virtual std::vector<Cell> playable(const Board& board) const = 0;
  virtual string label() const = 0;
};

class FreePlacement : public Placement {
 public:
  bool place(const Board&, long long row, long long col, Cell& out) const override {
    out = Cell{row, col};
    return true;
  }
  std::vector<Cell> playable(const Board& board) const override { return board.free(); }
  string label() const override { return ""; }
};

class GravityPlacement : public Placement {
 public:
  // The piece falls to the lowest free row of its column; false when the column is full.
  bool place(const Board& board, long long row, long long col, Cell& out) const override {
    if (!board.inside(0, col)) {
      out = Cell{row, col};
      return true;
    }
    for (long long r = board.n - 1; r >= 0; r -= 1)
      if (board.empty(r, col)) {
        out = Cell{r, col};
        return true;
      }
    return false;
  }
  std::vector<Cell> playable(const Board& board) const override {
    return board.free();
    std::vector<Cell> out;
    for (long long c = 0; c < board.n; c += 1) {
      Cell cell{0, 0};
      if (place(board, 0, c, cell)) out.push_back(cell);
    }
    std::stable_sort(out.begin(), out.end(), [](const Cell& a, const Cell& b) { return a.r != b.r ? a.r < b.r : a.c < b.c; });
    return out;
  }
  string label() const override { return " (gravity)"; }
};

class RuleBot;

struct Player {
  string name;
  string mark;
  RuleBot* strategy;
};

// Command: a move knows how to undo itself.
class Move {
 public:
  Player* player;
  long long row, col;
  Move(Player* p, long long r, long long c) : player(p), row(r), col(c) {}
  void apply(Board& b) const { b.set(row, col, player->mark); }
  void undo(Board& b) const { b.clear(row, col); }
};

struct Choice {
  long long row, col;
  string why;
};

// Chooses a cell for a computer player, with a short reason.
class RuleBot {
 public:
  Choice choose(Board& board, const Player& me, const std::vector<Player*>& others, long long k, const std::vector<Cell>& cells) {
    const std::vector<Cell>& free = cells;
    auto tryMark = [&](const string& mark, Cell& found) {
      for (const Cell& cell : free) {
        board.set(cell.r, cell.c, mark);
        bool w = board.wins(cell.r, cell.c, mark, k);
        board.clear(cell.r, cell.c);
        if (w) { found = cell; return true; }
      }
      return false;
    };
    // Priority: win now, else stop an opponent winning next, else the centre, else the first free cell.
    Cell hit{0, 0};
    if (tryMark(me.mark, hit)) return Choice{hit.r, hit.c, "win"};
    for (const Player* o : others)
      if (tryMark(o->mark, hit)) return Choice{hit.r, hit.c, "block"};
    long long mid = board.n / 2;
    for (const Cell& cell : free)
      if (cell.r == mid && cell.c == mid) return Choice{mid, mid, "centre"};
    if (free.empty()) odyssey::refuse("No free cell");
    return Choice{free[0].r, free[0].c, "first free"};
  }
};

class Game {
 public:
  long long k;
  std::vector<std::unique_ptr<Player>> players;
  std::vector<Move> history;
  long long turn = 0;
  bool over = false;
  string result;
  Board board;
  std::unique_ptr<Placement> placement;

  Game(long long n, bool nWhole, long long kk, bool kWhole, std::vector<std::unique_ptr<Player>> ps, std::unique_ptr<Placement> pl)
      : k(kk), players(std::move(ps)), board(check(n, nWhole, kk, kWhole)), placement(std::move(pl)) {
    std::set<string> marks;
    for (const auto& p : players) marks.insert(p->mark);
    if (players.size() < 2 || marks.size() != players.size()) odyssey::refuse("Need at least two players with different marks");
  }

  Player& current() {
    if (players.empty()) odyssey::refuse("No players");
    return *players[turn % static_cast<long long>(players.size())];
  }

  string describe() {
    string b = to_string(board.n) + "×" + to_string(board.n) + ", " + to_string(k) + " in a row" + placement->label() + ": ";
    for (size_t i = 0; i < players.size(); i++) {
      if (i > 0) b += " vs ";
      b += players[i]->name + " (" + players[i]->mark + ")";
    }
    return b + "; " + current().name + " to move";
  }

  string move(long long row, long long col) {
    if (current().strategy != nullptr) return "refused: it is " + current().name + "'s turn (a bot)";
    Cell cell{0, 0};
    if (!placement->place(board, row, col, cell)) return over ? "refused: game over" : "refused: column " + to_string(col) + " is full";
    return play(cell.r, cell.c, "");
  }

  string bot() {
    Player& me = current();
    if (me.strategy == nullptr) return "refused: " + me.name + " is not a bot";
    if (over) return "refused: game over";
    std::vector<Player*> others;
    for (const auto& p : players)
      if (p.get() != &me) others.push_back(p.get());
    Choice ch = me.strategy->choose(board, me, others, k, placement->playable(board));
    return play(ch.row, ch.col, " [" + ch.why + "]");
  }

  string undo() {
    if (history.empty()) return "refused: nothing to undo";
    Move last = history.back();
    history.pop_back();
    last.undo(board);
    turn -= 1;
    over = false;
    result.clear();
    return "undo " + last.player->name + "'s " + last.player->mark + " at (" + to_string(last.row) + "," + to_string(last.col) + "); " + current().name + " to move";
  }

  string render() const { return board.render(); }

  string play(long long row, long long col, const string& why) {
    if (!board.inside(row, col)) odyssey::refuse("(" + to_string(row) + "," + to_string(col) + ") is off the board");
    if (over) return "refused: game over";
    if (!board.empty(row, col)) return "refused: (" + to_string(row) + "," + to_string(col) + ") is taken";
    Player& p = current();
    Move m(&p, row, col);
    m.apply(board);
    history.push_back(m);
    turn += 1;
    string head = p.name + " " + p.mark + " at (" + to_string(row) + "," + to_string(col) + ")" + why;
    if (board.wins(row, col, p.mark, k)) { over = true; result = p.name + " wins"; }
    else if (board.free().empty()) { over = true; result = "draw"; }
    return head + "; " + (over ? result : current().name + " to move");
  }

 private:
  static int check(long long n, bool nWhole, long long k, bool kWhole) {
    if (!nWhole || n < 3 || !kWhole || k < 3 || k > n) odyssey::refuse("Need n ≥ 3 and 3 ≤ k ≤ n");
    return static_cast<int>(n);
  }
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  std::unique_ptr<Game> g;
  RuleBot bot;
  auto need = [&]() -> Game& {
    if (!g) odyssey::refuse("Start a game first");
    return *g;
  };
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "start") {
      std::vector<std::unique_ptr<Player>> players;
      for (const odyssey::Op& p : o.objs("players"))
        players.push_back(std::make_unique<Player>(Player{p.str("name"), p.str("mark"), p.has("bot") && p.boolean("bot") ? &bot : nullptr}));
      g = std::make_unique<Game>(o.num("n"), o.isWhole("n"), o.num("k"), o.isWhole("k"), std::move(players),
                                 o.has("gravity") && o.boolean("gravity") ? std::unique_ptr<Placement>(std::make_unique<GravityPlacement>()) : std::make_unique<FreePlacement>());
      out.push_back(g->describe());
    } else if (o.op == "move") out.push_back(need().move(o.num("row"), o.num("col")));
    else if (o.op == "bot") out.push_back(need().bot());
    else if (o.op == "undo") out.push_back(need().undo());
    else if (o.op == "board") out.push_back(need().render());
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
