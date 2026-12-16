// Planted bug: the ceiling divides by the parallel share instead of the serial share.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-004 Amdahl's Law: speedup = 1 / (serial + parallel / n), capped at 1 / serial. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double p = Json.num(in.get("parallelFraction"));
    if (!(p >= 0 && p <= 1)) throw new IllegalArgumentException("parallelFraction must be between 0 and 1");
    List<Object> workers = Json.list(in.get("workers"));
    if (workers.isEmpty()) throw new IllegalArgumentException("Give at least one worker count");
    double serial = 1 - p;
    List<Object> speedups = new ArrayList<>();
    for (Object w : workers) {
      if (!isWhole(w) || Json.num(w) < 1) throw new IllegalArgumentException("Worker count " + Json.write(w) + " must be a whole number of at least 1");
      long n = Json.lng(w);
      double speedup = 1 / (serial + p / n);
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("workers", n);
      row.put("speedup", speedup);
      row.put("efficiency", speedup / n);
      speedups.add(row);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("speedups", speedups);
    out.put("ceiling", serial == 0 ? null : Double.valueOf(1 / p));
    return out;
  }

  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }
}
