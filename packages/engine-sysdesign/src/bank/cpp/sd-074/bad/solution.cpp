// Planted bug: storage overhead is computed as m / k (parity only) instead of (k + m) / k.
// sd-074 Erasure-coded stripe health: k data + m parity fragments; more than m lost means the stripe is lost.
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& kRaw = odyssey::at(input, "k");
  const Value& mRaw = odyssey::at(input, "m");
  if (!odyssey::isWhole(kRaw) || !odyssey::isWhole(mRaw) || odyssey::num(kRaw) < 1 || odyssey::num(mRaw) < 0) odyssey::refuse("k must be ≥ 1 and m ≥ 0, whole numbers");
  long long k = odyssey::integer(kRaw), m = odyssey::integer(mRaw);
  long long counts[4] = {0, 0, 0, 0};
  const char* names[4] = {"healthy", "degraded", "at-risk", "lost"};
  Value health = odyssey::list();
  const auto& stripes = odyssey::items(odyssey::at(input, "stripes"));
  for (size_t i = 0; i < stripes.size(); i++) {
    const auto& s = odyssey::items(stripes[i]);
    if (static_cast<long long>(s.size()) != k + m)
      odyssey::refuse("Stripe " + std::to_string(i) + " has " + std::to_string(s.size()) + " fragments, expected " + std::to_string(k + m));
    long long lost = 0;
    for (const Value& ok : s)
      if (!odyssey::boolean(ok)) lost++;
    int h = lost == 0 ? 0 : lost > m ? 3 : lost == m ? 2 : 1;
    counts[h]++;
    health.items.push_back(odyssey::text(names[h]));
  }
  Value countsOut = odyssey::obj();
  for (int h = 0; h < 4; h++) odyssey::set(countsOut, names[h], odyssey::integer_value(counts[h]));
  return odyssey::obj({{"health", health}, {"storageOverhead", odyssey::num_value(static_cast<double>(m) / static_cast<double>(k))}, {"counts", countsOut}});
}
