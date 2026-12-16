// Planted bug: refilled tokens are not capped at the bucket capacity.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** sd-030 Token bucket: refill by elapsed time (capped at capacity), allow when enough tokens for the cost. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double capacity = Json.num(in.get("capacity"));
    double rate = Json.num(in.get("refillPerSecond"));
    if (!(capacity > 0) || !(rate >= 0)) throw new IllegalArgumentException("capacity must be positive and refillPerSecond not negative");
    double tokens = capacity;
    Double lastAt = null;
    List<Object> out = new ArrayList<>();
    for (Object o : Json.list(in.get("requests"))) {
      Map<String, Object> r = Json.map(o);
      double at = Json.num(r.get("at"));
      double cost = Json.num(r.get("cost"));
      if (lastAt != null && at < lastAt) throw new IllegalArgumentException("Requests must be in time order");
      if (!(cost > 0)) throw new IllegalArgumentException("cost must be positive");
      if (lastAt != null) tokens = tokens + (at - lastAt) * rate;
      lastAt = at;
      boolean allowed = tokens >= cost;
      if (allowed) tokens -= cost;
      out.add(allowed);
    }
    return out;
  }
}
