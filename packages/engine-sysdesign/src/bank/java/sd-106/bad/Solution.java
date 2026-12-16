// Planted bug: linear counting is never used, so small cardinalities get the biased raw estimate.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-106 HyperLogLog merge: register-wise max, then the HLL estimate with linear counting for small ranges. */
public final class Solution {
  private static double alpha(int m) {
    if (m == 16) return 0.673;
    if (m == 32) return 0.697;
    if (m == 64) return 0.709;
    return 0.7213 / (1 + 1.079 / m);
  }

  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> a = Json.list(in.get("a"));
    List<Object> b = Json.list(in.get("b"));
    int m = a.size();
    if (m != b.size()) throw new IllegalArgumentException("Sketches must have the same number of registers");
    if (m < 16 || (m & (m - 1)) != 0) throw new IllegalArgumentException("m must be a power of two ≥ 16");
    List<Object> all = new ArrayList<>(a);
    all.addAll(b);
    for (Object r : all) if (!isWhole(r) || Json.num(r) < 0) throw new IllegalArgumentException("Registers are non-negative whole numbers");
    List<Object> merged = new ArrayList<>();
    double sum = 0;
    int zeros = 0;
    for (int i = 0; i < m; i++) {
      double r = Math.max(Json.num(a.get(i)), Json.num(b.get(i)));
      merged.add(r);
      sum += Math.pow(2, -r);
      if (r == 0) zeros++;
    }
    double raw = (alpha(m) * m * m) / sum;
    double estimate = raw;
    if (raw <= 2.5 * m && zeros < 0) estimate = m * Math.log((double) m / zeros);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("merged", merged);
    out.put("estimate", estimate);
    return out;
  }
}
