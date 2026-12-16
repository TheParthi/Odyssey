// Planted bug: an entry from an older term is committed just by counting replicas.
// sd-085 Raft commit index: the highest index on a majority whose entry is from the current term.
#include <algorithm>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::vector<Value>& terms = odyssey::items(odyssey::at(input, "terms"));
  long long last = static_cast<long long>(terms.size());
  std::vector<double> match{static_cast<double>(last)};
  for (const Value& raw : odyssey::items(odyssey::at(input, "followerMatch"))) {
    double m = odyssey::num(raw);
    if (!odyssey::isWhole(raw) || m < 0 || m > last) odyssey::refuse("matchIndex " + odyssey::toJson(raw) + " must be between 0 and " + std::to_string(last));
    match.push_back(m);
  }
  const Value& ciRaw = odyssey::at(input, "commitIndex");
  if (!odyssey::isWhole(ciRaw) || odyssey::num(ciRaw) < 0 || odyssey::num(ciRaw) > last) odyssey::refuse("commitIndex must be within the log");
  long long commitIndex = odyssey::integer(ciRaw);
  double currentTerm = odyssey::num(odyssey::at(input, "currentTerm"));
  std::vector<double> sorted = match;
  std::stable_sort(sorted.begin(), sorted.end(), [](double a, double b) { return a > b; });
  double majorityMatch = sorted[match.size() / 2];
  for (long long n = last; n > commitIndex; n--) {
    size_t count = 0;
    for (double m : match) if (m >= n) count++;
    double term = odyssey::num(terms[n - 1]);
    bool majority = count * 2 > match.size();
    if (majority)
      return odyssey::obj({{"commitIndex", odyssey::integer_value(n)}, {"majorityMatch", odyssey::num_value(majorityMatch)}});
  }
  return odyssey::obj({{"commitIndex", odyssey::integer_value(commitIndex)}, {"majorityMatch", odyssey::num_value(majorityMatch)}});
}
