// Planted bug: reads are said to see the latest write when R + W equals N (>= instead of >).
// sd-007 Quorums under a partition: which side can read or write, R + W > N, and split-brain writes.
#include <set>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::vector<Value>& rawGroups = odyssey::items(odyssey::at(input, "groups"));
  std::set<std::string> seen;
  long long n = 0;
  for (const Value& g : rawGroups)
    for (const Value& m : odyssey::items(g)) {
      n++;
      if (!seen.insert(odyssey::str(m)).second) odyssey::refuse("A replica appears in two groups");
    }
  if (n == 0) odyssey::refuse("No replicas");
  const std::string range = "W and R must be whole numbers from 1 to N (" + std::to_string(n) + ")";
  const Value& wRaw = odyssey::at(input, "w");
  const Value& rRaw = odyssey::at(input, "r");
  if (!odyssey::isWhole(wRaw) || !odyssey::isWhole(rRaw)) odyssey::refuse(range);
  long long w = odyssey::integer(wRaw);
  long long r = odyssey::integer(rRaw);
  if (w < 1 || r < 1 || w > n || r > n) odyssey::refuse(range);
  Value groups = odyssey::list();
  int writers = 0;
  for (const Value& g : rawGroups) {
    long long size = static_cast<long long>(g.items.size());
    if (size >= w) writers++;
    groups.items.push_back(odyssey::obj({{"members", g}, {"canWrite", odyssey::boolean_value(size >= w)}, {"canRead", odyssey::boolean_value(size >= r)}}));
  }
  return odyssey::obj({{"n", odyssey::integer_value(n)}, {"groups", groups}, {"readsSeeLatestWrite", odyssey::boolean_value(r + w >= n)}, {"conflictingWritesPossible", odyssey::boolean_value(writers >= 2)}});
}
