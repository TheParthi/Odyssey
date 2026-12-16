// Planted bug: conflicts are checked against the partitions the writer writes, not the ones it read.
// sd-126 Lakehouse optimistic commits: a writer conflicts if any commit after its read version touched a partition it read.
#include <algorithm>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::vector<std::vector<std::string>> log;
  Value out = odyssey::list();
  for (const Value& a : odyssey::items(odyssey::at(input, "attempts"))) {
    const std::string& writer = odyssey::str(odyssey::at(a, "writer"));
    const Value& rvRaw = odyssey::at(a, "readVersion");
    double readVersion = odyssey::num(rvRaw);
    size_t current = log.size();
    if (readVersion < 0 || readVersion > static_cast<double>(current)) odyssey::refuse(writer + " read version " + odyssey::toJson(rvRaw) + " which does not exist");
    std::vector<std::string> reads;
    for (const Value& r : odyssey::items(odyssey::at(a, "writes"))) reads.push_back(odyssey::str(r));
    std::string result;
    for (size_t v = static_cast<size_t>(readVersion) + 1; v <= current && result.empty(); v++)
      for (const std::string& p : log[v - 1])
        if (std::find(reads.begin(), reads.end(), p) != reads.end()) {
          result = "conflict with " + std::to_string(v);
          break;
        }
    if (result.empty()) {
      std::vector<std::string> writes;
      for (const Value& w : odyssey::items(odyssey::at(a, "writes"))) writes.push_back(odyssey::str(w));
      log.push_back(writes);
      result = "committed " + std::to_string(log.size());
    }
    out.items.push_back(odyssey::text(result));
  }
  return out;
}
