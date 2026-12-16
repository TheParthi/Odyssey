// Planted bug: events at or before the checkpoint are applied again after a restart.
// sd-065 Incremental materialized view: apply each change after the checkpoint as +/- deltas to (sum, count).
#include <cmath>
#include <map>
#include <string>
#include <utility>

#include "odyssey.hpp"

using odyssey::Value;

using Groups = std::map<std::string, std::pair<double, double>>;  // sum, count

static void apply(Groups& groups, const Value& row, int sign) {
  const std::string& region = odyssey::str(odyssey::at(row, "region"));
  auto g = groups.count(region) ? groups[region] : std::make_pair(0.0, 0.0);
  double sum = g.first + sign * odyssey::num(odyssey::at(row, "amount"));
  double count = g.second + sign;
  if (count < 0) odyssey::refuse("Delete from " + region + " would make its count negative");
  if (count == 0) groups.erase(region);
  else groups[region] = {sum, count};
}

Value solve(const Value& input) {
  Groups groups;
  for (const Value& r : odyssey::items(odyssey::at(input, "view"))) {
    const auto& f = odyssey::items(r);
    groups[odyssey::str(f[0])] = {odyssey::num(f[1]), odyssey::num(f[2])};
  }
  double checkpoint = odyssey::num(odyssey::at(input, "checkpoint"));
  double prev = -INFINITY;
  for (const Value& e : odyssey::items(odyssey::at(input, "events"))) {
    double offset = odyssey::num(odyssey::at(e, "offset"));
    if (offset <= prev) odyssey::refuse("Change offsets must increase");
    prev = offset;
    const std::string& op = odyssey::str(odyssey::at(e, "op"));
    if (op == "insert") apply(groups, odyssey::at(e, "row"), 1);
    else if (op == "delete") apply(groups, odyssey::at(e, "row"), -1);
    else {
      apply(groups, odyssey::at(e, "before"), -1);
      apply(groups, odyssey::at(e, "after"), 1);
    }
    checkpoint = offset;
  }
  Value view = odyssey::list();
  for (auto& [g, v] : groups) view.items.push_back(odyssey::list({odyssey::text(g), odyssey::num_value(v.first), odyssey::num_value(v.second)}));
  return odyssey::obj({{"view", view}, {"checkpoint", odyssey::num_value(checkpoint)}});
}
