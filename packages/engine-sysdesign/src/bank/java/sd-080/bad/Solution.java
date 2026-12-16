// Planted bug: replica counts are added instead of taking the maximum, so a state delivered twice is counted twice.
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeSet;

/** sd-080 G-counter merge: take the per-replica maximum; the value is the sum. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Object> a = Json.map(in.get("a"));
    Map<String, Object> b = Json.map(in.get("b"));
    String[] sides = {"a", "b"};
    Map<String, Object>[] maps = new Map[] {a, b};
    for (int s = 0; s < 2; s++) {
      for (Map.Entry<String, Object> e : maps[s].entrySet()) {
        double v = Json.num(e.getValue());
        if (v != Math.rint(v) || v < 0) throw new IllegalArgumentException(sides[s] + "." + e.getKey() + ": counts must be non-negative whole numbers");
      }
    }
    TreeSet<String> keys = new TreeSet<>(a.keySet());
    keys.addAll(b.keySet());
    Map<String, Object> merged = new LinkedHashMap<>();
    long value = 0;
    for (String k : keys) {
      long m = (a.containsKey(k) ? Json.lng(a.get(k)) : 0) + (b.containsKey(k) ? Json.lng(b.get(k)) : 0);
      merged.put(k, m);
      value += m;
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("merged", merged);
    out.put("value", value);
    return out;
  }
}
