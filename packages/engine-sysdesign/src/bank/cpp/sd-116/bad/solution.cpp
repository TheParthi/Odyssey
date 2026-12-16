// Planted bug: a lost ack is treated like a success, so the checkpoint advances past an unacknowledged batch.
// sd-116 Log-shipping sidecar: advance the checkpoint only on an acknowledged batch; a lost ack means the batch is resent (at-least-once).
#include <algorithm>
#include <set>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& batchRaw = odyssey::at(input, "batch");
  if (!odyssey::isWhole(batchRaw) || odyssey::num(batchRaw) < 1) odyssey::refuse("Batch size must be a positive integer");
  long long batch = odyssey::integer(batchRaw);
  long long lines = odyssey::integer(odyssey::at(input, "lines"));
  const std::vector<Value>& outcomes = odyssey::items(odyssey::at(input, "outcomes"));
  long long checkpoint = 0, delivered = 0, duplicates = 0;
  std::set<long long> seen;
  Value log = odyssey::list();
  for (size_t attempt = 0; checkpoint < lines; attempt++) {
    long long from = checkpoint + 1;
    long long to = std::min(lines, checkpoint + batch);
    std::string outcome = attempt < outcomes.size() ? odyssey::str(outcomes[attempt]) : "ok";
    if (outcome != "fail") {
      for (long long i = from; i <= to; i++) {
        delivered++;
        if (!seen.insert(i).second) duplicates++;
      }
    }
    if (outcome != "fail") checkpoint = to;
    log.items.push_back(odyssey::text(std::to_string(from) + "-" + std::to_string(to) + " " + outcome));
  }
  return odyssey::obj({{"log", log}, {"delivered", odyssey::integer_value(delivered)}, {"duplicates", odyssey::integer_value(duplicates)}, {"checkpoint", odyssey::integer_value(checkpoint)}});
}
