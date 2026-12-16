// Planted bug: wasted work counts the whole late hop, not just the part after the deadline.
import java.util.LinkedHashMap;
import java.util.Map;

/** sd-027 gRPC deadlines: with propagation a hop that receives an expired call refuses; without, late work is wasted. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double deadline = Json.num(in.get("budgetMs"));
    if (!(deadline > 0)) throw new IllegalArgumentException("budgetMs must be positive");
    boolean propagate = Json.bool(in.get("propagate"));
    double now = 0;
    double wasted = 0;
    Map<String, Object> out = new LinkedHashMap<>();
    for (Object o : Json.list(in.get("hops"))) {
      Map<String, Object> h = Json.map(o);
      String service = Json.str(h.get("service"));
      double network = Json.num(h.get("networkMs"));
      double work = Json.num(h.get("workMs"));
      if (!(network >= 0) || !(work >= 0)) throw new IllegalArgumentException(service + ": times must not be negative");
      now += network;
      if (propagate && now >= deadline) {
        out.put("status", "DEADLINE_EXCEEDED");
        out.put("stoppedAt", service);
        out.put("wastedWorkMs", wasted);
        return out;
      }
      double start = now;
      now += work;
      wasted += Math.max(0, now > deadline ? now - start : 0);
    }
    out.put("status", now <= deadline ? "OK" : "DEADLINE_EXCEEDED");
    out.put("stoppedAt", null);
    out.put("wastedWorkMs", wasted);
    return out;
  }
}
