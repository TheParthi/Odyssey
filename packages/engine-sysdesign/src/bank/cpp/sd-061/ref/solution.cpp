// sd-061 Cross-shard top-k: k-way merge of per-shard sorted lists (higher score first, ties by id).
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& kRaw = odyssey::at(input, "k");
  if (!odyssey::isWhole(kRaw) || odyssey::num(kRaw) < 1) odyssey::refuse("k must be a whole number ≥ 1");
  double k = odyssey::num(kRaw);
  const auto& shards = odyssey::items(odyssey::at(input, "shards"));
  std::set<std::string> seen;
  for (size_t s = 0; s < shards.size(); s++) {
    const auto& list = odyssey::items(shards[s]);
    for (size_t i = 0; i < list.size(); i++) {
      const std::string& id = odyssey::str(odyssey::at(list[i], "id"));
      if (!seen.insert(id).second) odyssey::refuse("id " + id + " appears on two shards");
      if (i > 0 && odyssey::num(odyssey::at(list[i], "score")) > odyssey::num(odyssey::at(list[i - 1], "score"))) odyssey::refuse("shard " + std::to_string(s) + " is not sorted by score");
    }
  }
  std::vector<size_t> pos(shards.size(), 0);
  Value out = odyssey::list();
  while (static_cast<double>(out.items.size()) < k) {
    long best = -1;
    for (size_t s = 0; s < shards.size(); s++) {
      const auto& list = odyssey::items(shards[s]);
      if (pos[s] >= list.size()) continue;
      if (best < 0) { best = static_cast<long>(s); continue; }
      const Value& cand = list[pos[s]];
      const Value& cur = odyssey::items(shards[static_cast<size_t>(best)])[pos[static_cast<size_t>(best)]];
      double cs = odyssey::num(odyssey::at(cand, "score")), us = odyssey::num(odyssey::at(cur, "score"));
      if (cs > us || (cs == us && odyssey::str(odyssey::at(cand, "id")) < odyssey::str(odyssey::at(cur, "id")))) best = static_cast<long>(s);
    }
    if (best < 0) break;
    size_t b = static_cast<size_t>(best);
    Value r = odyssey::items(shards[b])[pos[b]];
    odyssey::set(r, "shard", odyssey::integer_value(best));
    out.items.push_back(r);
    pos[b]++;
  }
  return out;
}
