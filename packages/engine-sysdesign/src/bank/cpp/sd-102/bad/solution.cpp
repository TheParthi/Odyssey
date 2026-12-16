// Planted bug: a delivery that is already buffered is buffered again instead of reported as a duplicate.
// sd-102 Ordered idempotent consumer: apply each aggregate's events in sequence, buffer gaps, drop duplicates.
#include <algorithm>
#include <map>
#include <set>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  Value last = odyssey::obj();
  std::map<std::string, long long> lastOf;
  std::map<std::string, std::set<long long>> buffered;
  Value log = odyssey::list();
  for (const Value& d : odyssey::items(odyssey::at(input, "deliveries"))) {
    const std::string& agg = odyssey::str(odyssey::at(d, "agg"));
    const Value& seqRaw = odyssey::at(d, "seq");
    if (!odyssey::isWhole(seqRaw) || odyssey::num(seqRaw) < 1) odyssey::refuse("Sequence numbers start at 1");
    long long seq = odyssey::integer(seqRaw);
    long long done = lastOf.count(agg) ? lastOf[agg] : 0;
    std::set<long long>& buf = buffered[agg];
    std::string out;
    if (seq <= done) out = "duplicate " + agg + "#" + std::to_string(seq);
    else if (seq > done + 1) {
      buf.insert(seq);
      out = "buffer " + agg + "#" + std::to_string(seq);
    } else {
      out = "apply " + agg + "#" + std::to_string(seq);
      long long next = seq + 1;
      while (buf.erase(next) > 0) {
        out += "," + agg + "#" + std::to_string(next);
        next++;
      }
      lastOf[agg] = next - 1;
      odyssey::set(last, agg, odyssey::integer_value(next - 1));
    }
    log.items.push_back(odyssey::text(out));
  }
  std::vector<std::string> waiting;
  for (const auto& kv : buffered)
    for (long long n : kv.second) waiting.push_back(kv.first + "#" + std::to_string(n));
  std::sort(waiting.begin(), waiting.end());
  Value w = odyssey::list();
  for (const std::string& s : waiting) w.items.push_back(odyssey::text(s));
  return odyssey::obj({{"log", log}, {"last", last}, {"waiting", w}});
}
