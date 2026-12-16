// Planted bug: a key exactly on a node is given to the next node (> instead of >=).
// sd-005 Consistent hashing: which keys move when one node leaves the ring.
#include <algorithm>
#include <cmath>
#include <set>

#include "odyssey.hpp"

using odyssey::Value;

struct Node {
  std::string name;
  double position;
};

struct Move {
  std::string key, from, to;
};

// The first node at or clockwise after the position, wrapping past the top.
static const std::string& owner(const std::vector<Node>& sorted, double position) {
  for (const Node& n : sorted)
    if (n.position > position) return n.name;
  return sorted.front().name;
}

static double position(const Value& v, double ringSize) {
  bool number = v.kind == Value::Int || v.kind == Value::Real;
  double p = number ? odyssey::num(v) : -1;
  if (!(number && std::isfinite(p) && p == std::floor(p) && p >= 0 && p < ringSize))
    odyssey::refuse("Every position must be a whole number from 0 to " + odyssey::toJson(odyssey::num_value(ringSize - 1)));
  return p;
}

Value solve(const Value& input) {
  double ringSize = odyssey::num(odyssey::at(input, "ringSize"));
  const std::string& remove = odyssey::str(odyssey::at(input, "remove"));
  std::vector<Node> nodes;
  for (const Value& n : odyssey::items(odyssey::at(input, "nodes"))) nodes.push_back({odyssey::str(odyssey::at(n, "name")), position(odyssey::at(n, "position"), ringSize)});
  const std::vector<Value>& keys = odyssey::items(odyssey::at(input, "keys"));
  for (const Value& k : keys) position(odyssey::at(k, "position"), ringSize);
  std::set<double> positions;
  bool found = false;
  for (const Node& n : nodes) {
    positions.insert(n.position);
    if (n.name == remove) found = true;
  }
  if (positions.size() != nodes.size()) odyssey::refuse("Two nodes share a position");
  if (!found) odyssey::refuse("No node named " + remove);
  if (nodes.size() < 2) odyssey::refuse("Removing the only node leaves no owner for any key");
  std::vector<Node> before = nodes;
  std::stable_sort(before.begin(), before.end(), [](const Node& a, const Node& b) { return a.position < b.position; });
  std::vector<Node> after;
  for (const Node& n : before)
    if (n.name != remove) after.push_back(n);
  std::vector<Move> moves;
  for (const Value& k : keys) {
    double p = odyssey::num(odyssey::at(k, "position"));
    const std::string& from = owner(before, p);
    const std::string& to = owner(after, p);
    if (from != to) moves.push_back({odyssey::str(odyssey::at(k, "key")), from, to});
  }
  std::stable_sort(moves.begin(), moves.end(), [](const Move& a, const Move& b) { return a.key < b.key; });
  Value out = odyssey::list();
  for (const Move& m : moves) out.items.push_back(odyssey::obj({{"key", odyssey::text(m.key)}, {"from", odyssey::text(m.from)}, {"to", odyssey::text(m.to)}}));
  return out;
}
