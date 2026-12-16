// Planted bug: nodes present only in clock b are ignored.
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

/** sd-087 Compare vector clocks: before, after, equal or concurrent (missing entries count as 0). */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Object> a = Json.map(in.get("a"));
    Map<String, Object> b = Json.map(in.get("b"));
    check(a);
    check(b);
    boolean aLess = false;
    boolean bLess = false;
    Set<String> nodes = new LinkedHashSet<>(a.keySet());
        for (String node : nodes) {
      double x = a.containsKey(node) ? Json.num(a.get(node)) : 0;
      double y = b.containsKey(node) ? Json.num(b.get(node)) : 0;
      if (x < y) aLess = true;
      if (y < x) bLess = true;
    }
    return aLess && bLess ? "concurrent" : aLess ? "before" : bLess ? "after" : "equal";
  }

  private static void check(Map<String, Object> clock) {
    for (Object v : clock.values()) {
      boolean whole = v instanceof Long || (v instanceof Double && !Double.isInfinite((Double) v) && (Double) v == Math.rint((Double) v));
      if (!whole || Json.num(v) < 0) throw new IllegalArgumentException("Counters must be non-negative integers");
    }
  }
}
