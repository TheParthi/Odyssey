// Planted bug: replicas holding the newest version are also sent for read repair.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-084 Quorum read: newest of the first R responses wins; older ones among them need read repair. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    String[] keys = {"n", "w", "r"};
    for (String k : keys) {
      Object v = in.get(k);
      if (!isWhole(v) || Json.num(v) < 1) throw new IllegalArgumentException(k + " must be a whole number ≥ 1");
    }
    long n = Json.lng(in.get("n"));
    long w = Json.lng(in.get("w"));
    long r = Json.lng(in.get("r"));
    if (w > n || r > n) throw new IllegalArgumentException("w and r cannot exceed n");
    boolean overlap = r + w > n;
    List<Object> responses = Json.list(in.get("responses"));
    Map<String, Object> out = new LinkedHashMap<>();
    if (responses.size() < r) {
      out.put("ok", false);
      out.put("value", null);
      out.put("version", null);
      out.put("repair", new ArrayList<Object>());
      out.put("overlapGuaranteed", overlap);
      return out;
    }
    List<Map<String, Object>> used = new ArrayList<>();
    for (int i = 0; i < r; i++) used.add(Json.map(responses.get(i)));
    Map<String, Object> best = used.get(0);
    for (Map<String, Object> x : used) if (Json.num(x.get("version")) > Json.num(best.get("version"))) best = x;
    double newest = Json.num(best.get("version"));
    List<Object> repair = new ArrayList<>();
    for (Map<String, Object> x : used) if (Json.num(x.get("version")) <= newest) repair.add(Json.str(x.get("replica")));
    out.put("ok", true);
    out.put("value", best.get("value"));
    out.put("version", newest);
    out.put("repair", repair);
    out.put("overlapGuaranteed", overlap);
    return out;
  }

  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }
}
