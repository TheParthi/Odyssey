// Planted bug: a successful call does not reset the consecutive-failure count.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-114 Circuit breaker: open after threshold consecutive failures, reject until the cooldown, then allow one trial call. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object thRaw = in.get("threshold");
    double cooldown = Json.num(in.get("cooldown"));
    boolean whole = thRaw instanceof Long || (thRaw instanceof Double && !Double.isInfinite((Double) thRaw) && (Double) thRaw == Math.rint((Double) thRaw));
    if (!whole || Json.num(thRaw) < 1 || !(cooldown > 0)) throw new IllegalArgumentException("threshold must be ≥ 1 and cooldown > 0");
    long threshold = Json.lng(thRaw);
    String state = "closed";
    long failures = 0;
    double openedAt = 0;
    List<Object> results = new ArrayList<>();
    List<Object> states = new ArrayList<>();
    for (Object raw : Json.list(in.get("calls"))) {
      Map<String, Object> c = Json.map(raw);
      double t = Json.num(c.get("t"));
      boolean ok = Json.bool(c.get("ok"));
      if (state.equals("open") && t >= openedAt + cooldown) state = "half-open";
      if (state.equals("open")) results.add("reject");
      else {
        results.add("pass");
        if (state.equals("half-open")) {
          if (ok) {
            state = "closed";
            failures = 0;
          } else {
            state = "open";
            openedAt = t;
          }
        } else {
          failures = ok ? failures : failures + 1;
          if (failures >= threshold) {
            state = "open";
            openedAt = t;
          }
        }
      }
      states.add(state);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("results", results);
    out.put("states", states);
    return out;
  }
}
