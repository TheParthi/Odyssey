// Planted bug: a field present with a null value is counted as missing.
// sd-139 Log schema drift: compare records against a baseline schema for added fields, missing fields and type changes.
#include <algorithm>
#include <map>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
std::string typeOf(const Value& v) {
  switch (v.kind) {
    case Value::Null: return "null";
    case Value::List: return "array";
    case Value::Str: return "string";
    case Value::Int:
    case Value::Real: return "number";
    case Value::Bool: return "boolean";
    default: return "object";
  }
}
// True when the record has the key, even with a null value (get() treats null as absent).
bool present(const Value& r, const std::string& key) {
  for (const auto& f : r.fields) if (f.first == key) return true;
  return false;
}
}  // namespace

Value solve(const Value& input) {
  static const std::vector<std::string> types{"string", "number", "boolean", "object", "array", "null"};
  const Value& baseline = odyssey::at(input, "baseline");
  for (const auto& f : baseline.fields)
    if (f.second.kind != Value::Str || std::find(types.begin(), types.end(), f.second.s) == types.end())
      odyssey::refuse(f.first + ": unknown type " + (f.second.kind == Value::Str ? f.second.s : odyssey::toJson(f.second)));
  std::set<std::string> added;
  std::map<std::string, long long> missingCount;
  std::map<std::string, std::set<std::string>> seen;
  for (const Value& r : odyssey::items(odyssey::at(input, "records"))) {
    for (const auto& f : baseline.fields) if (!odyssey::has(r, f.first)) missingCount[f.first]++;
    for (const auto& f : r.fields) {
      if (!odyssey::has(baseline, f.first)) {
        added.insert(f.first);
        continue;
      }
      seen[f.first].insert(typeOf(f.second));
    }
  }
  Value missing = odyssey::list();
  for (const auto& kv : missingCount) missing.items.push_back(odyssey::obj({{"field", odyssey::text(kv.first)}, {"records", odyssey::integer_value(kv.second)}}));
  std::vector<std::string> changed;
  for (const auto& f : baseline.fields) {
    auto it = seen.find(f.first);
    if (it == seen.end()) continue;
    for (const std::string& t : it->second)
      if (t != f.second.s) {
        changed.push_back(f.first);
        break;
      }
  }
  std::sort(changed.begin(), changed.end());
  Value typeChanged = odyssey::list();
  for (const std::string& f : changed) {
    Value s = odyssey::list();
    for (const std::string& t : seen[f]) s.items.push_back(odyssey::text(t));
    typeChanged.items.push_back(odyssey::obj({{"field", odyssey::text(f)}, {"expected", odyssey::at(baseline, f)}, {"seen", s}}));
  }
  Value addedList = odyssey::list();
  for (const std::string& a : added) addedList.items.push_back(odyssey::text(a));
  return odyssey::obj({{"added", addedList}, {"missing", missing}, {"typeChanged", typeChanged}});
}
