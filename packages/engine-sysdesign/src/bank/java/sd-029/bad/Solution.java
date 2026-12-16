// Planted bug: a request exactly one window old still counts (< instead of <=).
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** sd-029 Sliding-log rate limiter: allow when fewer than `limit` requests in (at - window, at]. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double limit = Json.num(in.get("limit"));
    double w = Json.num(in.get("windowSeconds"));
    if (limit != Math.rint(limit) || limit < 1 || !(w > 0)) throw new IllegalArgumentException("limit must be a whole number ≥ 1 and windowSeconds positive");
    Map<String, ArrayDeque<Double>> logs = new HashMap<>();
    double last = Double.NEGATIVE_INFINITY;
    List<Object> out = new ArrayList<>();
    for (Object o : Json.list(in.get("requests"))) {
      Map<String, Object> r = Json.map(o);
      String client = Json.str(r.get("client"));
      double at = Json.num(r.get("at"));
      if (at < last) throw new IllegalArgumentException("Requests must be in time order");
      last = at;
      ArrayDeque<Double> log = logs.computeIfAbsent(client, k -> new ArrayDeque<>());
      while (!log.isEmpty() && log.peekFirst() < at - w) log.pollFirst();
      boolean allowed = log.size() < limit;
      if (allowed) log.addLast(at);
      out.add(allowed);
    }
    return out;
  }
}
