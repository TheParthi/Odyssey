// Planted bug: latitude bits come first instead of longitude bits.
import java.util.Map;

/** sd-105 Geohash encode: alternate longitude and latitude bisection bits, five bits per base-32 character. */
public final class Solution {
  private static final String BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double lat = Json.num(in.get("lat"));
    double lon = Json.num(in.get("lon"));
    if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) throw new IllegalArgumentException("Latitude must be in [-90, 90] and longitude in [-180, 180]");
    Object pRaw = in.get("precision");
    boolean whole = pRaw instanceof Long || (pRaw instanceof Double && !Double.isInfinite((Double) pRaw) && (Double) pRaw == Math.rint((Double) pRaw));
    if (!whole || Json.num(pRaw) < 1 || Json.num(pRaw) > 12) throw new IllegalArgumentException("precision must be 1 … 12");
    long precision = Json.lng(pRaw);
    double[] latR = {-90, 90};
    double[] lonR = {-180, 180};
    StringBuilder hash = new StringBuilder();
    int bits = 0;
    int count = 0;
    boolean evenBit = false;
    while (hash.length() < precision) {
      double[] range = evenBit ? lonR : latR;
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
        hash.append(BASE32.charAt(bits));
        bits = 0;
        count = 0;
      }
    }
    return hash.toString();
  }
}
