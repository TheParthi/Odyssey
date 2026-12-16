// Planted bug: an entry is still served at exactly its expiry time (< instead of <=).
import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-012 DNS TTL cache: entries expire at put time + TTL; when full, evict the entry closest to expiry. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double capacity = Json.num(in.get("capacity"));
    if (capacity != Math.rint(capacity) || capacity < 1) throw new IllegalArgumentException("capacity must be a whole number ≥ 1");
    Map<String, String> address = new LinkedHashMap<>();
    Map<String, Double> expiresAt = new LinkedHashMap<>();
    List<Object> results = new ArrayList<>();
    double now = Double.NEGATIVE_INFINITY;
    for (Object o : Json.list(in.get("ops"))) {
      Map<String, Object> op = Json.map(o);
      String kind = Json.str(op.get("op"));
      double at = Json.num(op.get("at"));
      if (at < now) throw new IllegalArgumentException("Time went backwards at " + kind + " " + Json.str(op.get("name")));
      now = at;
      String name = Json.str(op.get("name")).toLowerCase();
      Iterator<Map.Entry<String, Double>> it = expiresAt.entrySet().iterator();
      while (it.hasNext()) {
        Map.Entry<String, Double> e = it.next();
        if (e.getValue() < now) {
          address.remove(e.getKey());
          it.remove();
        }
      }
      if (kind.equals("put")) {
        double ttl = Json.num(op.get("ttl"));
        if (!(ttl >= 0)) throw new IllegalArgumentException("TTL for " + name + " must not be negative");
        if (ttl == 0) continue;
        if (!expiresAt.containsKey(name) && expiresAt.size() >= capacity) {
          String victim = null;
          double soonest = Double.POSITIVE_INFINITY;
          for (Map.Entry<String, Double> e : expiresAt.entrySet()) {
            if (e.getValue() < soonest) {
              soonest = e.getValue();
              victim = e.getKey();
            }
          }
          if (victim != null) {
            expiresAt.remove(victim);
            address.remove(victim);
          }
        }
        address.put(name, Json.str(op.get("address")));
        expiresAt.put(name, now + ttl);
      } else {
        results.add(address.get(name));
      }
    }
    return results;
  }
}
