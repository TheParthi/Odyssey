// Planted bug: the commit jumps to one past the highest finished offset instead of the end of the contiguous prefix.
// sd-041 Contiguous offset commits: commit only the finished prefix of each partition, every N completions.
#include <map>
#include <set>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& every = odyssey::at(input, "commitEvery");
  if (!odyssey::isWhole(every) || odyssey::num(every) < 1) odyssey::refuse("commitEvery must be ≥ 1");
  long long n = odyssey::integer(every);
  std::map<std::string, double> committed;
  std::map<std::string, std::set<double>> done;
  for (const auto& [p, v] : odyssey::at(input, "committed").fields) {
    committed[p] = odyssey::num(v);
    done[p];
  }
  Value commits = odyssey::list();
  const auto& processed = odyssey::items(odyssey::at(input, "processed"));
  for (size_t i = 0; i < processed.size(); i++) {
    const std::string& partition = odyssey::str(odyssey::at(processed[i], "partition"));
    auto base = committed.find(partition);
    if (base == committed.end()) odyssey::refuse("Unknown partition " + partition);
    double offset = odyssey::num(odyssey::at(processed[i], "offset"));
    if (offset >= base->second) done[partition].insert(offset);
    if (static_cast<long long>(i + 1) % n != 0) continue;
    for (auto& [p, value] : committed) {
      double next = value;
      auto& s = done[p];
      if (!s.empty()) {
        next = *s.rbegin() + 1;
        s.clear();
      }
      if (next != value) {
        value = next;
        commits.items.push_back(odyssey::obj({{"at", odyssey::integer_value(static_cast<long long>(i))}, {"partition", odyssey::text(p)}, {"offset", odyssey::num_value(next)}}));
      }
    }
  }
  long long would = 0;
  for (auto& [p, s] : done) would += static_cast<long long>(s.size());
  Value fin = odyssey::obj();
  for (auto& [p, v] : committed) odyssey::set(fin, p, odyssey::num_value(v));
  return odyssey::obj({{"commits", commits}, {"final", fin}, {"wouldReprocess", odyssey::integer_value(would)}});
}
