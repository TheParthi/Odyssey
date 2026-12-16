// Planted bug: the chosen server's current weight is reset to 0 instead of having the total subtracted.
// sd-021 Smooth weighted round robin (nginx): add weights, pick the highest current, subtract the total.
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::vector<std::string> names;
  std::vector<long long> weights;
  for (const Value& s : odyssey::items(odyssey::at(input, "servers"))) {
    const std::string& name = odyssey::str(odyssey::at(s, "name"));
    const Value& w = odyssey::at(s, "weight");
    if (!odyssey::isWhole(w) || odyssey::num(w) < 0) odyssey::refuse(name + ": weight must be a whole number ≥ 0");
    names.push_back(name);
    weights.push_back(odyssey::integer(w));
  }
  long long total = 0;
  for (long long w : weights) total += w;
  if (total == 0) odyssey::refuse("At least one server needs a positive weight");
  std::vector<long long> current(names.size(), 0), count(names.size(), 0);
  Value sequence = odyssey::list();
  double picks = odyssey::num(odyssey::at(input, "picks"));
  for (long long k = 0; k < picks; k++) {
    for (size_t i = 0; i < current.size(); i++) current[i] += weights[i];
    size_t best = 0;
    for (size_t i = 0; i < current.size(); i++)
      if (current[i] > current[best]) best = i;
    current[best] = 0;
    sequence.items.push_back(odyssey::text(names[best]));
    count[best]++;
  }
  Value counts = odyssey::obj();
  for (size_t i = 0; i < names.size(); i++) {
    long long prior = counts.get(names[i]) ? counts.get(names[i])->i : 0;
    odyssey::set(counts, names[i], odyssey::integer_value(prior + count[i]));
  }
  return odyssey::obj({{"sequence", sequence}, {"counts", counts}});
}
