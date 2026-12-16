// Planted bug: a resolved event is sent even when the alert was not firing.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-134 Alert de-duplication: notify on firing, repeat only after repeatInterval, notify resolved once; suppress the rest. */
public final class Solution {
  private static final class State {
    boolean firing;
    double last = Double.NEGATIVE_INFINITY;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double repeatInterval = Json.num(in.get("repeatInterval"));
    if (!(repeatInterval > 0)) throw new IllegalArgumentException("repeatInterval must be positive");
    Map<String, State> states = new HashMap<>();
    List<Object> notifications = new ArrayList<>();
    long suppressed = 0;
    double lastT = Double.NEGATIVE_INFINITY;
    for (Object raw : Json.list(in.get("events"))) {
      Map<String, Object> e = Json.map(raw);
      double t = Json.num(e.get("t"));
      String key = Json.str(e.get("key"));
      if (t < lastT) throw new IllegalArgumentException("Events must be in time order");
      lastT = t;
      State s = states.get(key);
      if (s == null) {
        s = new State();
        states.put(key, s);
      }
      String kind = null;
      if (Json.str(e.get("state")).equals("firing")) {
        if (!s.firing) kind = "firing";
        else if (t - s.last >= repeatInterval) kind = "repeat";
        if (kind != null) {
          s.firing = true;
          s.last = t;
        }
      } else {
        kind = "resolved";
        s.firing = false;
      }
      if (kind == null) suppressed++;
      else {
        Map<String, Object> n = new LinkedHashMap<>();
        n.put("t", e.get("t"));
        n.put("key", key);
        n.put("kind", kind);
        notifications.add(n);
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("notifications", notifications);
    out.put("suppressed", suppressed);
    return out;
  }
}
