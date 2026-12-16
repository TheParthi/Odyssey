// Planted bug: a removed field is reported as an error even when its number was reserved.
// sd-032 Protobuf schema evolution: removed numbers must be reserved, types must not change, renames warn.
#include <algorithm>
#include <map>
#include <set>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

using Msgs = std::vector<std::pair<double, std::string>>;

static Value order(Msgs xs) {
  std::stable_sort(xs.begin(), xs.end(), [](const auto& a, const auto& b) { return a.first < b.first; });
  Value out = odyssey::list();
  for (auto& m : xs) out.items.push_back(odyssey::text(m.second));
  return out;
}

Value solve(const Value& input) {
  const auto& old = odyssey::items(odyssey::at(input, "old"));
  const auto& next = odyssey::items(odyssey::at(input, "next"));
  for (const auto* schema : {&old, &next}) {
    std::set<double> nums;
    for (const Value& f : *schema) nums.insert(odyssey::num(odyssey::at(f, "number")));
    if (nums.size() != schema->size()) odyssey::refuse("Field numbers must be unique within a schema");
  }
  std::map<double, const Value*> byNum;
  for (const Value& f : next) byNum[odyssey::num(odyssey::at(f, "number"))] = &f;
  std::set<double> reserved;
  for (const Value& r : odyssey::items(odyssey::at(input, "reserved"))) reserved.insert(odyssey::num(r));
  Msgs errors, warnings;
  for (const Value& o : old) {
    double num = odyssey::num(odyssey::at(o, "number"));
    std::string label = odyssey::toJson(odyssey::at(o, "number"));
    const std::string& name = odyssey::str(odyssey::at(o, "name"));
    const std::string& type = odyssey::str(odyssey::at(o, "type"));
    auto it = byNum.find(num);
    if (it == byNum.end()) {
      errors.push_back({num, "field " + label + " (" + name + ") removed without reserving its number"});
    } else {
      const std::string& ntype = odyssey::str(odyssey::at(*it->second, "type"));
      const std::string& nname = odyssey::str(odyssey::at(*it->second, "name"));
      if (ntype != type) errors.push_back({num, "field " + label + " type changed " + type + " → " + ntype});
      if (nname != name) warnings.push_back({num, "field " + label + " renamed " + name + " → " + nname + " (breaks JSON clients)"});
    }
  }
  for (const Value& n : next) {
    double num = odyssey::num(odyssey::at(n, "number"));
    if (reserved.count(num) != 0) errors.push_back({num, "field " + odyssey::toJson(odyssey::at(n, "number")) + " (" + odyssey::str(odyssey::at(n, "name")) + ") uses a reserved number"});
  }
  bool compatible = errors.empty();
  return odyssey::obj({{"compatible", odyssey::boolean_value(compatible)}, {"errors", order(errors)}, {"warnings", order(warnings)}});
}
