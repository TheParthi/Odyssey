// Planted bug: longitude does not wrap around the antimeridian; an edge cell gets no east/west neighbour.
// sd-110 Geohash neighbours: decode to a (column, row) cell, step in eight directions (longitude wraps, latitude does not), re-encode.
#include "odyssey.hpp"

using odyssey::Value;

namespace {
const std::string BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";

std::string encode(long long x, long long y, int n, int lonBits, int latBits) {
  std::string s;
  int v = 0;
  for (int i = 0; i < n; i++) {
    bool fromLon = i % 2 == 0;
    int pos = fromLon ? lonBits - 1 - i / 2 : latBits - 1 - (i - 1) / 2;
    v = v * 2 + static_cast<int>(((fromLon ? x : y) >> pos) & 1);
    if (i % 5 == 4) {
      s += BASE32[v];
      v = 0;
    }
  }
  return s;
}
}  // namespace

Value solve(const Value& input) {
  const std::string& h = odyssey::str(odyssey::at(input, "hash"));
  if (h.empty()) odyssey::refuse("Not a geohash");
  for (char ch : h) if (BASE32.find(ch) == std::string::npos) odyssey::refuse("Not a geohash");
  int n = static_cast<int>(h.size()) * 5;
  long long lon = 0;
  long long lat = 0;
  for (int i = 0; i < n; i++) {
    int bit = (static_cast<int>(BASE32.find(h[i / 5])) >> (4 - i % 5)) & 1;
    if (i % 2 == 0) lon = lon * 2 + bit;
    else lat = lat * 2 + bit;
  }
  int lonBits = (n + 1) / 2;
  int latBits = n / 2;
  const char* names[] = {"n", "ne", "e", "se", "s", "sw", "w", "nw"};
  const int steps[8][2] = {{1, 0}, {1, 1}, {0, 1}, {-1, 1}, {-1, 0}, {-1, -1}, {0, -1}, {1, -1}};
  Value result = odyssey::obj();
  for (int k = 0; k < 8; k++) {
    long long y = lat + steps[k][0];
    long long x = lon + steps[k][1];
    odyssey::set(result, names[k], x < 0 || x >= (1LL << lonBits) || y < 0 || y >= (1LL << latBits) ? odyssey::null_value() : odyssey::text(encode(x, y, n, lonBits, latBits)));
  }
  return result;
}
