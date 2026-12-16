// Planted bug: a window is closed only once the watermark passes its end, not when it reaches it.
// sd-125 Tumbling windows with a watermark: events for windows already closed (end ≤ maxT − lateness) are dropped.
#include <algorithm>
#include <array>
#include <cmath>
#include <map>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double size = odyssey::num(odyssey::at(input, "size"));
  double lateness = odyssey::num(odyssey::at(input, "lateness"));
  if (!(size > 0) || lateness < 0) odyssey::refuse("size must be positive and lateness non-negative");
  std::map<double, std::array<double, 3>> acc;
  double maxT = -INFINITY;
  long long dropped = 0;
  for (const Value& raw : odyssey::items(odyssey::at(input, "events"))) {
    const std::vector<Value>& ev = odyssey::items(raw);
    double t = odyssey::num(ev.at(0));
    double v = odyssey::num(ev.at(1));
    maxT = std::max(maxT, t);
    double watermark = maxT - lateness;
    double start = std::floor(t / size) * size;
    if (start + size < watermark) {
      dropped++;
      continue;
    }
    auto it = acc.find(start);
    if (it == acc.end()) it = acc.emplace(start, std::array<double, 3>{0, 0, -INFINITY}).first;
    it->second[0]++;
    it->second[1] += v;
    it->second[2] = std::max(it->second[2], v);
  }
  Value windows = odyssey::list();
  if (!acc.empty()) {
    double hi = acc.rbegin()->first;
    for (double s = acc.begin()->first; s <= hi; s += size) {
      auto it = acc.find(s);
      if (it == acc.end())
        windows.items.push_back(odyssey::list({odyssey::num_value(s), odyssey::integer_value(0), odyssey::integer_value(0), odyssey::null_value()}));
      else
        windows.items.push_back(odyssey::list({odyssey::num_value(s), odyssey::num_value(it->second[0]), odyssey::num_value(it->second[1]), odyssey::num_value(it->second[2])}));
    }
  }
  return odyssey::obj({{"windows", windows}, {"dropped", odyssey::integer_value(dropped)}});
}
