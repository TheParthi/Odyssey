// Planted bug: a slot whose call ends exactly now is still counted as busy.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-113 Bulkhead admission: each pool has its own concurrency limit, so one slow dependency cannot take every slot. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Object> pools = Json.map(in.get("pools"));
    Map<String, List<Double>> active = new LinkedHashMap<>();
    Map<String, Object> rejected = new LinkedHashMap<>();
    for (String p : pools.keySet()) {
      active.put(p, new ArrayList<Double>());
      rejected.put(p, 0L);
    }
    double lastT = Double.NEGATIVE_INFINITY;
    List<Object> results = new ArrayList<>();
    for (Object raw : Json.list(in.get("requests"))) {
      Map<String, Object> r = Json.map(raw);
      double t = Json.num(r.get("t"));
      String pool = Json.str(r.get("pool"));
      if (t < lastT) throw new IllegalArgumentException("Requests must be in time order");
      lastT = t;
      List<Double> ends = active.get(pool);
      if (ends == null || pools.get(pool) == null) throw new IllegalArgumentException("Unknown pool " + pool);
      double max = Json.num(pools.get(pool));
      List<Double> still = new ArrayList<>();
      for (double e : ends) if (e >= t) still.add(e);
      active.put(pool, still);
      if (still.size() < max) {
        still.add(t + Json.num(r.get("duration")));
        results.add("admitted");
      } else {
        rejected.put(pool, (Long) rejected.get(pool) + 1);
        results.add("rejected");
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("results", results);
    out.put("rejected", rejected);
    return out;
  }
}
