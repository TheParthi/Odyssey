// Planted bug: an entry is still served at exactly its expiry time (<= instead of <).
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-045 Coalescing cache misses: concurrent misses for a key wait on the one fetch in flight. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double fetchMs = Json.num(in.get("fetchMs"));
    double ttlMs = Json.num(in.get("ttlMs"));
    if (!(fetchMs > 0) || !(ttlMs > 0)) throw new IllegalArgumentException("fetchMs and ttlMs must be positive");
    boolean coalesce = Json.bool(in.get("coalesce"));
    Map<String, double[]> state = new HashMap<>(); // readyAt, expiresAt
    long fetches = 0;
    double last = Double.NEGATIVE_INFINITY;
    List<Object> results = new ArrayList<>();
    for (Object o : Json.list(in.get("gets"))) {
      Map<String, Object> g = Json.map(o);
      double at = Json.num(g.get("at"));
      if (at < last) throw new IllegalArgumentException("gets must be in time order");
      last = at;
      String key = Json.str(g.get("key"));
      double[] s = state.get(key);
      if (s != null && at >= s[0] && at <= s[1]) {
        results.add("hit");
      } else if (s != null && at < s[0] && coalesce) {
        results.add("miss-wait");
      } else {
        fetches++;
        double readyAt = at + fetchMs;
        state.put(key, new double[] {readyAt, readyAt + ttlMs});
        results.add("miss-fetch");
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("results", results);
    out.put("backendFetches", fetches);
    return out;
  }
}
