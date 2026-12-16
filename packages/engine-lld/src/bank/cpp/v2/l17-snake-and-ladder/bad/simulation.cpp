// Planted bug: the game reads the jump's stored end instead of asking it, so a portal leaves the player where they landed.
// Snake and Ladder (lld-17): the reference design in C++.
// The dice is injected (a scripted one here), so every game can be replayed exactly.
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

class ScriptedDice {
 public:
  void set(double value) {
    if (value != std::floor(value) || value < 1 || value > 6) odyssey::refuse("Dice shows 1 to 6");
    next = static_cast<long long>(value);
    loaded = true;
  }
  long long roll() {
    if (!loaded) odyssey::refuse("No dice value loaded");
    loaded = false;
    return next;
  }

 private:
  long long next = 0;
  bool loaded = false;
};

class Jump {
 public:
  long long start;
  long long end;
  std::string kind;
  Jump(long long s, long long e, std::string k) : start(s), end(e), kind(std::move(k)) {}
  virtual ~Jump() = default;
  virtual bool isSnake() const { return false; }
  virtual bool isLadder() const { return false; }
  virtual bool isPortal() const { return false; }
  // Where a player who lands here ends up. A fixed jump goes to its end.
  virtual long long destination() const { return end; }
};

class Snake : public Jump {
 public:
  Snake(long long s, long long e) : Jump(s, e, "snake") {}
  bool isSnake() const override { return true; }
};

class Ladder : public Jump {
 public:
  Ladder(long long s, long long e) : Jump(s, e, "ladder") {}
  bool isLadder() const override { return true; }
};

// The random source for portals, injected (scripted here) so every game can be replayed exactly.
class ScriptedSquares {
 public:
  void set(double square) {
    next = square;
    loaded = true;
  }
  double pick() {
    if (!loaded) odyssey::refuse("No portal value loaded");
    loaded = false;
    return next;
  }

 private:
  double next = 0;
  bool loaded = false;
};

// A portal sends the player to a square chosen by the random source when they land.
class Portal : public Jump {
 public:
  Portal(long long s, long long size, ScriptedSquares& source) : Jump(s, s, "portal"), size(size), source(source) {}
  bool isPortal() const override { return true; }
  long long destination() const override {
    double to = source.pick();
    if (to != std::floor(to) || to < 1 || to > static_cast<double>(size)) {
      std::string shown = to == std::floor(to) ? std::to_string(static_cast<long long>(to)) : std::to_string(to);
      odyssey::refuse("Portal square " + shown + " is off the board");
    }
    return static_cast<long long>(to);
  }

 private:
  long long size;
  ScriptedSquares& source;
};

class Board {
 public:
  long long size;
  Board(long long size_, std::vector<std::unique_ptr<Jump>> list) : size(size_) {
    for (auto& j : list) {
      if (j->isSnake() && j->end >= j->start) odyssey::refuse("Snake at " + std::to_string(j->start) + " must go down");
      if (j->isLadder() && j->end <= j->start) odyssey::refuse("Ladder at " + std::to_string(j->start) + " must go up");
      if (j->start <= 1 || j->start >= size || j->end < 1 || j->end > size)
        odyssey::refuse("Jump " + std::to_string(j->start) + "→" + std::to_string(j->end) + " is off the board");
      if (jumpAt(j->start) != nullptr) odyssey::refuse("Two jumps start at " + std::to_string(j->start));
      jumps.push_back(std::move(j));
    }
    // No chains: a jump may not end where another starts, so one move has at most one jump.
    for (const auto& j : jumps)
      if (!j->isPortal() && jumpAt(j->end) != nullptr) odyssey::refuse("A jump ends at " + std::to_string(j->end) + ", where another starts");
  }
  const Jump* jumpAt(long long square) const {
    for (const auto& j : jumps)
      if (j->start == square) return j.get();
    return nullptr;
  }

 private:
  std::vector<std::unique_ptr<Jump>> jumps;  // insertion order
};

struct Player {
  std::string name;
  long long position = 0;
};

class Game {
 public:
  Game(std::unique_ptr<Board> b, std::vector<Player> p, ScriptedDice& d) : board(std::move(b)), players(std::move(p)), dice(d) {
    if (players.size() < 2) odyssey::refuse("At least two players");
  }
  std::string playTurn() {
    if (winner != nullptr) return "refused: game over";
    Player& p = players[turnIndex % players.size()];
    turnIndex += 1;
    long long rolled = dice.roll();
    long long from = p.position;
    long long target = from + rolled;
    // Exact finish: overshooting the last square wastes the turn.
    if (target > board->size) return p.name + " rolls " + std::to_string(rolled) + ": " + std::to_string(from) + " stays (needs " + std::to_string(board->size - from) + ")";
    p.position = target;
    std::string line = p.name + " rolls " + std::to_string(rolled) + ": " + std::to_string(from) + "→" + std::to_string(target);
    const Jump* jump = board->jumpAt(target);
    if (jump != nullptr) {
      p.position = jump->end;
      line += ", " + jump->kind + " to " + std::to_string(p.position);
    }
    if (p.position == board->size) {
      winner = &p;
      line += " and wins";
    }
    return line;
  }

 private:
  std::unique_ptr<Board> board;
  std::vector<Player> players;
  ScriptedDice& dice;
  size_t turnIndex = 0;
  const Player* winner = nullptr;
};

// An array index key ("0", "17", ...), which JavaScript's Object.entries lists first, in numeric order.
static bool isIndex(const std::string& k) {
  if (k.empty() || k.size() > 10) return false;
  for (char c : k)
    if (c < '0' || c > '9') return false;
  if (k.size() > 1 && k[0] == '0') return false;
  return std::strtoll(k.c_str(), nullptr, 10) < 4294967295LL;
}

using Entry = std::pair<std::string, const odyssey::Value*>;

static std::vector<Entry> entries(const odyssey::Op& o, const std::string& key) {
  const odyssey::Value* raw = o.raw(key);
  if (raw == nullptr || raw->kind != odyssey::Value::Object) odyssey::refuse("Field " + key + " must be an object");
  std::vector<Entry> indices, rest;
  for (const auto& f : raw->fields) (isIndex(f.first) ? indices : rest).emplace_back(f.first, &f.second);
  std::stable_sort(indices.begin(), indices.end(), [](const Entry& a, const Entry& b) { return std::strtoll(a.first.c_str(), nullptr, 10) < std::strtoll(b.first.c_str(), nullptr, 10); });
  indices.insert(indices.end(), rest.begin(), rest.end());
  return indices;
}

static std::string show(const odyssey::Value& v) {
  if (v.kind == odyssey::Value::Int) return std::to_string(v.i);
  if (v.kind == odyssey::Value::Str) return v.s;
  return "?";
}

static long long startOf(const Entry& e) {
  const std::string& k = e.first;
  size_t first = !k.empty() && k[0] == '-' ? 1 : 0;
  bool whole = k.size() > first && k.size() <= 15;
  for (size_t i = first; i < k.size() && whole; i++)
    if (k[i] < '0' || k[i] > '9') whole = false;
  if (!whole) odyssey::refuse("Jump " + k + "→" + show(*e.second) + " is off the board");
  return std::strtoll(k.c_str(), nullptr, 10);
}

static long long endOf(const Entry& e) {
  const odyssey::Value& v = *e.second;
  if (v.kind == odyssey::Value::Int) return v.i;
  if (v.kind == odyssey::Value::Real && v.d == std::floor(v.d)) return static_cast<long long>(v.d);
  odyssey::refuse("Jump " + e.first + "→" + show(v) + " is off the board");
}

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  ScriptedDice dice;
  ScriptedSquares squares;
  std::unique_ptr<Game> game;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "game") {
      std::vector<std::unique_ptr<Jump>> jumps;
      for (const Entry& e : entries(o, "snakes")) jumps.push_back(std::make_unique<Snake>(startOf(e), endOf(e)));
      for (const Entry& e : entries(o, "ladders")) jumps.push_back(std::make_unique<Ladder>(startOf(e), endOf(e)));
      if (o.has("portals"))
        for (long long s : o.nums("portals")) jumps.push_back(std::make_unique<Portal>(s, o.num("size"), squares));
      auto board = std::make_unique<Board>(o.num("size"), std::move(jumps));
      std::vector<Player> players;
      for (const std::string& n : o.strings("players")) players.push_back(Player{n});
      size_t count = players.size();
      game = std::make_unique<Game>(std::move(board), std::move(players), dice);
      out.push_back("board " + std::to_string(o.num("size")) + ", " + std::to_string(count) + " players");
    } else if (o.op == "roll") {
      if (!game) odyssey::refuse("Start a game first");
      dice.set(o.dbl("value"));
      if (o.has("portalTo")) squares.set(o.dbl("portalTo"));
      out.push_back(game->playTurn());
    } else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
