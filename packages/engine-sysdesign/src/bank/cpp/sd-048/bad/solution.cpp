// Planted bug: each stored value is the plain delta, not the delta of deltas.
// sd-048 Delta-of-delta timestamp encoding (Gorilla): first value, first delta, then changes in the delta.
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::vector<long long> ts;
  for (const Value& v : odyssey::items(odyssey::at(input, "timestamps"))) {
    if (!odyssey::isWhole(v)) odyssey::refuse("timestamps must be whole seconds");
    ts.push_back(odyssey::integer(v));
    if (ts.size() > 1 && ts.back() < ts[ts.size() - 2]) odyssey::refuse("timestamps must not go backwards");
  }
  Value dods = odyssey::list();
  long long zeros = 0;
  for (size_t i = 2; i < ts.size(); i++) {
    long long dod = ts[i] - ts[i - 1];
    dods.items.push_back(odyssey::integer_value(dod));
    if (dod == 0) zeros++;
  }
  return odyssey::obj({{"first", ts.empty() ? odyssey::null_value() : odyssey::integer_value(ts[0])},
                       {"firstDelta", ts.size() < 2 ? odyssey::null_value() : odyssey::integer_value(ts[1] - ts[0])},
                       {"deltaOfDeltas", dods},
                       {"zeros", odyssey::integer_value(zeros)}});
}
