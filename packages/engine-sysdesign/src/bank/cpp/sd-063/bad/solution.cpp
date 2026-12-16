// Planted bug: the hottest shard is the one with the most keys, not the most requests.
// sd-063 Hash shard load: hash mod n per key; balanced key counts can still hide a hot shard.
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& nRaw = odyssey::at(input, "shards");
  if (!odyssey::isWhole(nRaw) || odyssey::num(nRaw) < 1) odyssey::refuse("shards must be a whole number ≥ 1");
  long long n = odyssey::integer(nRaw);
  std::vector<long long> keys(static_cast<size_t>(n), 0);
  std::vector<double> reqs(static_cast<size_t>(n), 0);
  double total = 0;
  bool haveHot = false;
  std::string hotKey;
  double hotReq = 0;
  for (const Value& k : odyssey::items(odyssey::at(input, "keys"))) {
    const std::string& key = odyssey::str(odyssey::at(k, "key"));
    const Value& hash = odyssey::at(k, "hash");
    if (!odyssey::isWhole(hash) || odyssey::num(hash) < 0 || odyssey::num(hash) > 4294967295.0) odyssey::refuse(key + ": hash must be an unsigned 32-bit integer");
    double requests = odyssey::num(odyssey::at(k, "requests"));
    if (!(requests >= 0)) odyssey::refuse(key + ": requests must not be negative");
    size_t shard = static_cast<size_t>(odyssey::integer(hash) % n);
    keys[shard]++;
    reqs[shard] += requests;
    total += requests;
    if (!haveHot || requests > hotReq) {
      haveHot = true;
      hotKey = key;
      hotReq = requests;
    }
  }
  size_t hottest = 0;
  for (size_t i = 0; i < reqs.size(); i++)
    if (keys[i] > keys[hottest]) hottest = i;
  double mean = total / static_cast<double>(n);
  Value keysOut = odyssey::list(), reqsOut = odyssey::list();
  for (size_t i = 0; i < keys.size(); i++) {
    keysOut.items.push_back(odyssey::integer_value(keys[i]));
    reqsOut.items.push_back(odyssey::num_value(reqs[i]));
  }
  Value hot = (!haveHot || total == 0) ? odyssey::null_value() : odyssey::obj({{"key", odyssey::text(hotKey)}, {"share", odyssey::num_value(hotReq / total)}});
  return odyssey::obj({{"keysPerShard", keysOut},
                       {"requestsPerShard", reqsOut},
                       {"hottestShard", odyssey::integer_value(static_cast<long long>(hottest))},
                       {"imbalance", odyssey::num_value(mean == 0 ? 1 : reqs[hottest] / mean)},
                       {"hottestKey", hot}});
}
