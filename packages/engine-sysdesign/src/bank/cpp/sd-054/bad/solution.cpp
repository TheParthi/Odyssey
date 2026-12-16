// Planted bug: tombstones are dropped at every level, not only the bottommost one.
// sd-054 SSTable compaction: newer tables win; tombstones are dropped only at the bottommost level.
#include <map>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  bool bottommost = odyssey::boolean(odyssey::at(input, "bottommost"));
  std::map<std::string, Value> latest;
  long long overwritten = 0;
  const auto& tables = odyssey::items(odyssey::at(input, "tables"));
  for (size_t i = 0; i < tables.size(); i++) {
    const auto& t = odyssey::items(tables[i]);
    for (size_t j = 1; j < t.size(); j++)
      if (odyssey::str(odyssey::items(t[j - 1])[0]) >= odyssey::str(odyssey::items(t[j])[0])) odyssey::refuse("Table " + std::to_string(i) + " must be sorted with unique keys");
    for (const Value& e : t) {
      const auto& kv = odyssey::items(e);
      const std::string& k = odyssey::str(kv[0]);
      if (latest.count(k) != 0) overwritten++;
      latest[k] = kv.size() > 1 ? kv[1] : odyssey::null_value();
    }
  }
  long long dropped = 0;
  Value entries = odyssey::list();
  for (auto& [k, v] : latest) {
    if (v.kind == Value::Null) {
      dropped++;
      continue;
    }
    entries.items.push_back(odyssey::list({odyssey::text(k), v}));
  }
  return odyssey::obj({{"entries", entries}, {"overwritten", odyssey::integer_value(overwritten)}, {"droppedTombstones", odyssey::integer_value(dropped)}});
}
