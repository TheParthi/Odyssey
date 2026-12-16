// Planted bug: the continuation bit is set on the last byte instead of the earlier ones.
// sd-028 Protobuf varint: 7 bits per byte, lowest group first, top bit set when more bytes follow.
#include <cmath>
#include <cstdio>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static std::vector<int> encode(const Value& raw) {
  double value = odyssey::num(raw);
  if (!odyssey::isWhole(raw) || std::fabs(value) > 9007199254740991.0 || value < 0) odyssey::refuse(odyssey::toJson(raw) + " is not an unsigned safe integer");
  long long rest = odyssey::integer(raw);
  std::vector<int> bytes;
  do {
    int low7 = static_cast<int>(rest % 128);
    rest /= 128;
    bytes.push_back(rest == 0 ? low7 + 128 : low7);
  } while (rest > 0);
  return bytes;
}

Value solve(const Value& input) {
  Value out = odyssey::list();
  for (const Value& v : odyssey::items(odyssey::at(input, "values"))) {
    std::string hex;
    for (int b : encode(v)) {
      char buf[4];
      std::snprintf(buf, sizeof buf, "%02x", b);
      if (!hex.empty()) hex += ' ';
      hex += buf;
    }
    out.items.push_back(odyssey::text(hex));
  }
  return out;
}
