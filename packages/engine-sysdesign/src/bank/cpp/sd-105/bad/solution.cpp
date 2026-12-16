// Planted bug: latitude bits come first instead of longitude bits.
// sd-105 Geohash encode: alternate longitude and latitude bisection bits, five bits per base-32 character.
#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  static const std::string BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";
  double lat = odyssey::num(odyssey::at(input, "lat"));
  double lon = odyssey::num(odyssey::at(input, "lon"));
  if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) odyssey::refuse("Latitude must be in [-90, 90] and longitude in [-180, 180]");
  const Value& pRaw = odyssey::at(input, "precision");
  if (!odyssey::isWhole(pRaw) || odyssey::num(pRaw) < 1 || odyssey::num(pRaw) > 12) odyssey::refuse("precision must be 1 … 12");
  size_t precision = static_cast<size_t>(odyssey::integer(pRaw));
  double latR[2] = {-90, 90};
  double lonR[2] = {-180, 180};
  std::string hash;
  int bits = 0;
  int count = 0;
  bool evenBit = false;
  while (hash.size() < precision) {
    double* range = evenBit ? lonR : latR;
    double v = evenBit ? lon : lat;
    double mid = (range[0] + range[1]) / 2;
    if (v >= mid) {
      bits = bits * 2 + 1;
      range[0] = mid;
    } else {
      bits = bits * 2;
      range[1] = mid;
    }
    evenBit = !evenBit;
    if (++count == 5) {
      hash += BASE32[bits];
      bits = 0;
      count = 0;
    }
  }
  return odyssey::text(hash);
}
