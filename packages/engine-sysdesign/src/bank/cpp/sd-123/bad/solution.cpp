// Planted bug: a single file is reported as a rewritten group too.
// sd-123 Compact small files: greedily pack consecutive files up to the target size; only groups of two or more are rewritten.
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double target = odyssey::num(odyssey::at(input, "target"));
  const std::vector<Value>& sizes = odyssey::items(odyssey::at(input, "sizes"));
  bool negative = false;
  for (const Value& s : sizes) if (odyssey::num(s) < 0) negative = true;
  if (!(target > 0) || negative) odyssey::refuse("Target must be positive and sizes non-negative");
  Value groups = odyssey::list();
  long long filesAfter = 0;
  double rewritten = 0;
  Value cur = odyssey::list();
  double sum = 0;
  auto close = [&]() {
    if (cur.items.empty()) return;
    filesAfter++;
    if (cur.items.size() >= 1) {
      groups.items.push_back(cur);
      rewritten += sum;
    }
    cur = odyssey::list();
    sum = 0;
  };
  for (size_t i = 0; i < sizes.size(); i++) {
    double s = odyssey::num(sizes[i]);
    if (!cur.items.empty() && sum + s > target) close();
    cur.items.push_back(odyssey::integer_value(static_cast<long long>(i)));
    sum += s;
  }
  close();
  return odyssey::obj({{"groups", groups}, {"filesAfter", odyssey::integer_value(filesAfter)}, {"rewritten", odyssey::num_value(rewritten)}});
}
