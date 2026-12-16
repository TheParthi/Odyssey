// Planted bug: an entry is kept until strictly after its expiry, so an id seen again exactly at expiry is called a duplicate.
import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-124 Stream de-duplication with a TTL: remember each id until it expires; state size is bounded by the TTL. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double ttl = Json.num(in.get("ttl"));
    if (!(ttl > 0)) throw new IllegalArgumentException("ttl must be positive");
    Map<String, Double> seen = new LinkedHashMap<>();
    long maxState = 0;
    double lastT = Double.NEGATIVE_INFINITY;
    List<Object> results = new ArrayList<>();
    for (Object raw : Json.list(in.get("events"))) {
      Map<String, Object> e = Json.map(raw);
      String id = Json.str(e.get("id"));
      double t = Json.num(e.get("t"));
      if (t < lastT) throw new IllegalArgumentException("Events must be in time order");
      lastT = t;
      for (Iterator<Double> it = seen.values().iterator(); it.hasNext();) if (it.next() < t) it.remove();
      boolean dup = seen.containsKey(id);
      if (!dup) seen.put(id, t + ttl);
      maxState = Math.max(maxState, seen.size());
      results.add(dup ? "dup" : "new");
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("results", results);
    out.put("maxState", maxState);
    return out;
  }
}
