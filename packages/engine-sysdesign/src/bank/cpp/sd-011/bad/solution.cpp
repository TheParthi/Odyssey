// Planted bug: the carry out of bit 15 is dropped instead of added back in.
// sd-011 Internet checksum: big-endian 16-bit words, end-around carry, ones' complement.
#include <cstdio>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::vector<unsigned> bytes;
  for (const Value& b : odyssey::items(odyssey::at(input, "bytes"))) {
    double d = odyssey::num(b);
    if (!odyssey::isWhole(b) || d < 0 || d > 255) odyssey::refuse("Every byte must be a whole number from 0 to 255");
    bytes.push_back(static_cast<unsigned>(d));
  }
  unsigned sum = 0;
  for (size_t i = 0; i < bytes.size(); i += 2) {
    unsigned word = (bytes[i] << 8) | (i + 1 < bytes.size() ? bytes[i + 1] : 0u);
    sum += word;
    sum = sum & 0xffffu;
  }
  unsigned checksum = ~sum & 0xffffu;
  char hex[8];
  std::snprintf(hex, sizeof hex, "%04x", checksum);
  return odyssey::obj({{"checksum", odyssey::integer_value(checksum)}, {"hex", odyssey::text(hex)}});
}
