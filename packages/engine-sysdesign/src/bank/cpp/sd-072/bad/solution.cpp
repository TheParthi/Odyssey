// Planted bug: the third replica goes on the writer's rack instead of the second replica's rack.
// sd-072 Rack-aware replica placement (HDFS style): writer, then another rack, then that rack again, then any.
#include <set>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

struct Node {
  std::string name, rack;
};

struct Placement {
  std::vector<Node> nodes;
  std::vector<Node> chosen;
  std::set<std::string> used;
  size_t replicas = 0;

  // The first unused node in queue order that passes `ok`.
  template <typename Pred>
  void take(Pred ok) {
    if (chosen.size() >= replicas) return;
    for (const Node& n : nodes)
      if (used.count(n.name) == 0 && ok(n)) {
        chosen.push_back(n);
        used.insert(n.name);
        return;
      }
  }
};

Value solve(const Value& input) {
  Placement p;
  std::set<std::string> names;
  for (const Value& n : odyssey::items(odyssey::at(input, "nodes"))) {
    p.nodes.push_back({odyssey::str(odyssey::at(n, "name")), odyssey::str(odyssey::at(n, "rack"))});
    names.insert(p.nodes.back().name);
  }
  if (names.size() != p.nodes.size()) odyssey::refuse("Node names must be unique");
  const std::string& writer = odyssey::str(odyssey::at(input, "writer"));
  const Node* first = nullptr;
  for (const Node& n : p.nodes)
    if (n.name == writer) first = &n;
  if (first == nullptr) odyssey::refuse("Writer " + writer + " is not a known node");
  const Value& r = odyssey::at(input, "replicas");
  if (!odyssey::isWhole(r) || odyssey::num(r) < 1 || odyssey::num(r) > static_cast<double>(p.nodes.size())) odyssey::refuse("replicas must be between 1 and " + std::to_string(p.nodes.size()));
  p.replicas = static_cast<size_t>(odyssey::integer(r));
  Node w = *first;
  p.chosen.push_back(w);
  p.used.insert(w.name);
  p.take([&w](const Node& n) { return n.rack != w.rack; });
  if (p.chosen.size() > 1) {
    std::string rack2 = w.rack;
    p.take([&rack2](const Node& n) { return n.rack == rack2; });
  }
  while (p.chosen.size() < p.replicas) {
    size_t before = p.chosen.size();
    p.take([](const Node&) { return true; });
    if (p.chosen.size() == before) break;
  }
  Value placement = odyssey::list();
  std::set<std::string> racks;
  for (const Node& c : p.chosen) {
    placement.items.push_back(odyssey::text(c.name));
    racks.insert(c.rack);
  }
  return odyssey::obj({{"placement", placement}, {"racksUsed", odyssey::integer_value(static_cast<long long>(racks.size()))}});
}
