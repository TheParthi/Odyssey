// Planted bug: longitude does not wrap around the antimeridian; an edge cell gets no east/west neighbour.
import java.util.LinkedHashMap;
import java.util.Map;

/** sd-110 Geohash neighbours: decode to a (column, row) cell, step in eight directions (longitude wraps, latitude does not), re-encode. */
public final class Solution {
  private static final String BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";
  private static final String[] NAMES = {"n", "ne", "e", "se", "s", "sw", "w", "nw"};
  private static final int[][] STEPS = {{1, 0}, {1, 1}, {0, 1}, {-1, 1}, {-1, 0}, {-1, -1}, {0, -1}, {1, -1}};

  public static Object solve(Object input) {
    String h = Json.str(Json.map(input).get("hash"));
    if (h.isEmpty()) throw new IllegalArgumentException("Not a geohash");
    for (int i = 0; i < h.length(); i++) if (BASE32.indexOf(h.charAt(i)) < 0) throw new IllegalArgumentException("Not a geohash");
    int n = h.length() * 5;
    long lon = 0;
    long lat = 0;
    for (int i = 0; i < n; i++) {
      int bit = (BASE32.indexOf(h.charAt(i / 5)) >> (4 - i % 5)) & 1;
      if (i % 2 == 0) lon = lon * 2 + bit;
      else lat = lat * 2 + bit;
    }
    int lonBits = (n + 1) / 2;
    int latBits = n / 2;
    Map<String, Object> result = new LinkedHashMap<>();
    for (int k = 0; k < NAMES.length; k++) {
      long y = lat + STEPS[k][0];
      long x = lon + STEPS[k][1];
      result.put(NAMES[k], x < 0 || x >= (1L << lonBits) || y < 0 || y >= (1L << latBits) ? null : encode(x, y, n, lonBits, latBits));
    }
    return result;
  }

  private static String encode(long x, long y, int n, int lonBits, int latBits) {
    StringBuilder s = new StringBuilder();
    int v = 0;
    for (int i = 0; i < n; i++) {
      boolean fromLon = i % 2 == 0;
      int pos = fromLon ? lonBits - 1 - i / 2 : latBits - 1 - (i - 1) / 2;
      v = v * 2 + (int) (((fromLon ? x : y) >> pos) & 1);
      if (i % 5 == 4) {
        s.append(BASE32.charAt(v));
        v = 0;
      }
    }
    return s.toString();
  }
}
