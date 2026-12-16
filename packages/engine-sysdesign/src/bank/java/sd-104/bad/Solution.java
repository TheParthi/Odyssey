// Planted bug: the estimate takes the maximum over the rows instead of the minimum.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-104 Count-min sketch: one counter per row per key; the estimate is the minimum over the rows. */
public final class Solution {
  private static final double P = 97;

  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object widthRaw = in.get("width");
    if (!isWhole(widthRaw) || Json.num(widthRaw) < 1) throw new IllegalArgumentException("width must be a whole number ≥ 1");
    int width = (int) Json.lng(widthRaw);
    List<Object> rows = Json.list(in.get("rows"));
    if (rows.isEmpty()) throw new IllegalArgumentException("At least one hash row is needed");
    List<Object> stream = Json.list(in.get("stream"));
    List<Object> queries = Json.list(in.get("queries"));
    List<Object> keys = new ArrayList<>(stream);
    keys.addAll(queries);
    for (Object k : keys) if (!isWhole(k) || Json.num(k) < 0) throw new IllegalArgumentException("Keys must be non-negative whole numbers");
    double[] a = new double[rows.size()];
    double[] b = new double[rows.size()];
    for (int i = 0; i < rows.size(); i++) {
      a[i] = Json.num(Json.map(rows.get(i)).get("a"));
      b[i] = Json.num(Json.map(rows.get(i)).get("b"));
    }
    long[][] table = new long[rows.size()][width];
    for (Object k : stream) {
      double key = Json.num(k);
      for (int i = 0; i < rows.size(); i++) table[i][col(a[i], b[i], key, width)]++;
    }
    List<Object> estimates = new ArrayList<>();
    for (Object k : queries) {
      double key = Json.num(k);
      long est = 0;
      for (int i = 0; i < rows.size(); i++) est = Math.max(est, table[i][col(a[i], b[i], key, width)]);
      estimates.add(est);
    }
    List<Object> tableOut = new ArrayList<>();
    for (long[] row : table) {
      List<Object> r = new ArrayList<>();
      for (long x : row) r.add(x);
      tableOut.add(r);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("estimates", estimates);
    out.put("table", tableOut);
    return out;
  }

  private static int col(double a, double b, double key, int width) {
    return (int) (((a * key + b) % P) % width);
  }
}
