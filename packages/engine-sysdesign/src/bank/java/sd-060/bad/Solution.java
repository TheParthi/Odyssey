// Planted bug: waiting exactly the timeout counts as a timeout (>= instead of >).
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-060 Connection pool: take the earliest-free connection; time out if the wait would exceed the limit. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double size = Json.num(in.get("poolSize"));
    double timeout = Json.num(in.get("acquireTimeoutMs"));
    if (size != Math.rint(size) || size < 1 || !(timeout >= 0)) throw new IllegalArgumentException("poolSize must be ≥ 1 and acquireTimeoutMs ≥ 0");
    double[] freeAt = new double[(int) size];
    java.util.Arrays.fill(freeAt, Double.NEGATIVE_INFINITY);
    double last = Double.NEGATIVE_INFINITY;
    List<Object> out = new ArrayList<>();
    for (Object o : Json.list(in.get("requests"))) {
      Map<String, Object> r = Json.map(o);
      String id = Json.str(r.get("id"));
      double at = Json.num(r.get("at"));
      if (at < last) throw new IllegalArgumentException("Requests must be in arrival order");
      last = at;
      double hold = Json.num(r.get("holdMs"));
      if (!(hold > 0)) throw new IllegalArgumentException(id + ": holdMs must be positive");
      int slot = 0;
      for (int i = 1; i < freeAt.length; i++) if (freeAt[i] < freeAt[slot]) slot = i;
      double start = Math.max(at, freeAt[slot]);
      double waited = start - at;
      Map<String, Object> res = new LinkedHashMap<>();
      res.put("id", id);
      if (waited >= timeout) {
        res.put("status", "timeout");
        res.put("waitedMs", timeout);
      } else {
        freeAt[slot] = start + hold;
        res.put("status", "ok");
        res.put("waitedMs", waited);
      }
      out.add(res);
    }
    return out;
  }
}
