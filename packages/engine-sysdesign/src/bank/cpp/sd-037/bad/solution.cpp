// Planted bug: only the arriving change is checked: buffered successors are not drained once the gap fills.
// sd-037 Ordered CDC: buffer changes until the next LSN arrives, apply in LSN order, ignore duplicates.
#include <map>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  Value table = odyssey::obj();
  std::map<long long, const Value*> buffer;
  Value applied = odyssey::list();
  long long next = odyssey::integer(odyssey::at(input, "startLsn"));
  for (const Value& c : odyssey::items(odyssey::at(input, "arrivals"))) {
    const Value& raw = odyssey::at(c, "lsn");
    if (!odyssey::isWhole(raw)) odyssey::refuse("lsn must be a whole number");
    long long lsn = odyssey::integer(raw);
    if (lsn < next || buffer.count(lsn) != 0) continue;
    buffer[lsn] = &c;
    for (auto it = buffer.find(next); it != buffer.end(); it = buffer.end()) {
      const Value& ready = *it->second;
      const std::string& key = odyssey::str(odyssey::at(ready, "key"));
      if (odyssey::str(odyssey::at(ready, "op")) == "upsert") {
        odyssey::set(table, key, odyssey::text(odyssey::str(odyssey::at(ready, "value"))));
      } else {
        std::erase_if(table.fields, [&key](const auto& f) { return f.first == key; });
      }
      applied.items.push_back(odyssey::integer_value(next));
      buffer.erase(it);
      next++;
    }
  }
  Value buffered = odyssey::list();
  for (auto& [lsn, c] : buffer) buffered.items.push_back(odyssey::integer_value(lsn));
  return odyssey::obj({{"table", table}, {"appliedOrder", applied}, {"nextLsn", odyssey::integer_value(next)}, {"buffered", buffered}});
}
