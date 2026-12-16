// Planted bug: the recovered block is OR-ed instead of XOR-ed with the surviving blocks.
// sd-073 XOR parity recovery: parity XOR every surviving block leaves the one missing block.
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static bool isByte(const Value& x) {
  return odyssey::isWhole(x) && odyssey::num(x) >= 0 && odyssey::num(x) <= 255;
}

Value solve(const Value& input) {
  const auto& blocks = odyssey::items(odyssey::at(input, "blocks"));
  const auto& parity = odyssey::items(odyssey::at(input, "parity"));
  long long missing = 0;
  for (const Value& b : blocks)
    if (b.kind == Value::Null) missing++;
  if (missing != 1) odyssey::refuse("XOR parity can rebuild exactly one missing block; " + std::to_string(missing) + " are missing");
  size_t len = parity.size();
  std::vector<const Value*> all;
  for (const Value& b : blocks) all.push_back(&b);
  all.push_back(&odyssey::at(input, "parity"));
  for (const Value* b : all) {
    if (b->kind == Value::Null) continue;
    const auto& bytes = odyssey::items(*b);
    bool ok = bytes.size() == len;
    for (const Value& x : bytes) ok = ok && isByte(x);
    if (!ok) odyssey::refuse("Blocks must be byte arrays of equal length");
  }
  std::vector<long long> out;
  for (const Value& x : parity) out.push_back(odyssey::integer(x));
  for (const Value& b : blocks) {
    if (b.kind == Value::Null) continue;
    const auto& bytes = odyssey::items(b);
    for (size_t j = 0; j < len; j++) out[j] |= odyssey::integer(bytes[j]);
  }
  Value result = odyssey::list();
  for (long long x : out) result.items.push_back(odyssey::integer_value(x));
  return result;
}
