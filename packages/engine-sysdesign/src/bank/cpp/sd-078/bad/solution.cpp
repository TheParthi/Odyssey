// Planted bug: ELECTION messages are counted only to live nodes, not to every higher node.
// sd-078 Bully election: each starter messages every higher node; live ones answer OK and start their own.
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const auto& rawNodes = odyssey::items(odyssey::at(input, "nodes"));
  std::set<double> nodes;
  for (const Value& n : rawNodes) nodes.insert(odyssey::num(n));
  if (nodes.size() != rawNodes.size()) odyssey::refuse("Node ids must be unique");
  std::set<double> alive;
  for (const Value& a : odyssey::items(odyssey::at(input, "alive"))) {
    alive.insert(odyssey::num(a));
    if (nodes.count(odyssey::num(a)) == 0) odyssey::refuse("Alive node " + odyssey::toJson(a) + " is not in the cluster");
  }
  const Value& initRaw = odyssey::at(input, "initiator");
  double initiator = odyssey::num(initRaw);
  if (alive.count(initiator) == 0) odyssey::refuse("The initiator must be alive");
  long long election = 0, ok = 0;
  double leader = initiator;
  std::set<double> started, pending{initiator};
  while (!pending.empty()) {
    double s = *pending.begin();
    pending.erase(pending.begin());
    if (started.count(s) != 0) continue;
    started.insert(s);
    std::vector<double> answering;
    for (auto it = nodes.upper_bound(s); it != nodes.end(); ++it) {
      if (alive.count(*it) != 0) {
        election++;
        answering.push_back(*it);
      }
    }
    ok += static_cast<long long>(answering.size());
    if (answering.empty()) leader = s;
    for (double n : answering)
      if (started.count(n) == 0) pending.insert(n);
  }
  return odyssey::obj({{"leader", odyssey::num_value(leader)},
                       {"electionMessages", odyssey::integer_value(election)},
                       {"okMessages", odyssey::integer_value(ok)},
                       {"coordinatorMessages", odyssey::integer_value(static_cast<long long>(alive.size()) - 1)}});
}
