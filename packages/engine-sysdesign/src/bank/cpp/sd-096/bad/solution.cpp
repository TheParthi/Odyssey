// Planted bug: a side with a prepared participant still aborts, as if it were only waiting.
// sd-096 Three-phase commit under a partition: each side runs the termination rule alone and the sides can disagree.
#include <algorithm>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::vector<Value>& sides = odyssey::items(odyssey::at(input, "sides"));
  if (sides.empty()) odyssey::refuse("At least one side is needed");
  const std::vector<std::string> known{"waiting", "prepared", "committed", "aborted"};
  Value decisions = odyssey::list();
  std::set<std::string> distinct;
  for (size_t i = 0; i < sides.size(); i++) {
    std::vector<std::string> side;
    for (const Value& s : odyssey::items(sides[i])) side.push_back(odyssey::str(s));
    if (side.empty()) odyssey::refuse("Side " + std::to_string(i) + " has no participants");
    for (const std::string& s : side)
      if (std::find(known.begin(), known.end(), s) == known.end()) odyssey::refuse("Unknown state " + s);
    auto has = [&](const char* s) { return std::find(side.begin(), side.end(), s) != side.end(); };
    if (has("committed") && has("aborted")) odyssey::refuse("Side " + std::to_string(i) + " already holds both outcomes");
    std::string d = has("committed") ? "commit" : has("aborted") ? "abort" : "abort";
    distinct.insert(d);
    decisions.items.push_back(odyssey::text(d));
  }
  return odyssey::obj({{"decisions", decisions}, {"split", odyssey::boolean_value(distinct.size() > 1)}});
}
