// Planted bug: the checkpoint jumps to the highest ack, skipping gaps.
// sd-098 Outbox checkpoint: advance only over a contiguous run of acks; acks above a gap are held.
#include <set>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& cpRaw = odyssey::at(input, "checkpoint");
  if (!odyssey::isWhole(cpRaw) || odyssey::num(cpRaw) < 0) odyssey::refuse("checkpoint must be a whole number ≥ 0");
  long long cp = odyssey::integer(cpRaw);
  std::set<long long> above;
  Value afterEach = odyssey::list();
  for (const Value& raw : odyssey::items(odyssey::at(input, "acks"))) {
    if (!odyssey::isWhole(raw) || odyssey::num(raw) < 1) odyssey::refuse("Sequence numbers start at 1");
    long long a = odyssey::integer(raw);
    if (a > cp) {
      above.insert(a);
      cp = a;
      above.erase(above.begin(), above.upper_bound(cp));
    }
    afterEach.items.push_back(odyssey::integer_value(cp));
  }
  Value pending = odyssey::list();
  for (long long x : above) pending.items.push_back(odyssey::integer_value(x));
  return odyssey::obj({{"afterEach", afterEach}, {"final", odyssey::integer_value(cp)}, {"pending", pending}});
}
