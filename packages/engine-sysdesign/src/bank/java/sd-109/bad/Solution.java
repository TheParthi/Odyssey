// Planted bug: the running candidate check compares against phi of the whole stream instead of the part seen so far.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-109 Heavy hitters with a count-min sketch: keep keys whose estimate reaches phi of the stream so far, then re-check at the end. */
public final class Solution {
  private final double[] a;
  private final double[] b;
  private final int width;
  private final long[][] table;

  private Solution(double[] a, double[] b, int width) {
    this.a = a;
    this.b = b;
    this.width = width;
    this.table = new long[a.length][width];
  }

  private int col(int i, double key) {
    return (int) (((a[i] * key + b[i]) % 97) % width);
  }

  private long est(double key) {
    long m = Long.MAX_VALUE;
    for (int i = 0; i < a.length; i++) m = Math.min(m, table[i][col(i, key)]);
    return m;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object widthRaw = in.get("width");
    List<Object> rows = Json.list(in.get("rows"));
    boolean whole = widthRaw instanceof Long || (widthRaw instanceof Double && !Double.isInfinite((Double) widthRaw) && (Double) widthRaw == Math.rint((Double) widthRaw));
    if (!whole || Json.num(widthRaw) < 1 || rows.isEmpty()) throw new IllegalArgumentException("width ≥ 1 and at least one row are required");
    double phi = Json.num(in.get("phi"));
    if (!(phi > 0 && phi <= 1)) throw new IllegalArgumentException("phi must be in (0, 1]");
    double[] a = new double[rows.size()];
    double[] b = new double[rows.size()];
    for (int i = 0; i < rows.size(); i++) {
      a[i] = Json.num(Json.map(rows.get(i)).get("a"));
      b[i] = Json.num(Json.map(rows.get(i)).get("b"));
    }
    Solution s = new Solution(a, b, (int) Json.lng(widthRaw));
    Set<Long> candidates = new LinkedHashSet<>();
    long seen = 0;
    for (Object k : Json.list(in.get("stream"))) {
      boolean kWhole = k instanceof Long || (k instanceof Double && !Double.isInfinite((Double) k) && (Double) k == Math.rint((Double) k));
      if (!kWhole || Json.num(k) < 0) throw new IllegalArgumentException("Keys must be non-negative whole numbers");
      long key = Json.lng(k);
      for (int i = 0; i < a.length; i++) s.table[i][s.col(i, key)]++;
      seen++;
      if (s.est(key) >= phi * Json.list(in.get("stream")).size()) candidates.add(key);
    }
    double threshold = phi * seen;
    List<long[]> hitters = new ArrayList<>();
    for (long key : candidates) {
      long e = s.est(key);
      if (e >= threshold) hitters.add(new long[] {key, e});
    }
    hitters.sort((x, y) -> x[1] != y[1] ? Long.compare(y[1], x[1]) : Long.compare(x[0], y[0]));
    List<Object> list = new ArrayList<>();
    for (long[] h : hitters) {
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("key", h[0]);
      row.put("estimate", h[1]);
      list.add(row);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("threshold", threshold);
    out.put("hitters", list);
    return out;
  }
}
