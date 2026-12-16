// Planted bug: missed beats are rounded up, so a partly elapsed interval already counts as missed.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-077 Missed heartbeats: whole intervals of silence; at least one is suspect, deadAfter or more is dead. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double interval = Json.num(in.get("interval"));
    double deadAfter = Json.num(in.get("deadAfter"));
    double now = Json.num(in.get("now"));
    if (!(interval > 0)) throw new IllegalArgumentException("interval must be positive");
    if (deadAfter != Math.rint(deadAfter) || deadAfter < 1) throw new IllegalArgumentException("deadAfter must be a whole number ≥ 1");
    List<Object> out = new ArrayList<>();
    for (Object o : Json.list(in.get("lastSeen"))) {
      Map<String, Object> s = Json.map(o);
      String node = Json.str(s.get("node"));
      double at = Json.num(s.get("at"));
      if (at > now) throw new IllegalArgumentException(node + ": last heartbeat is in the future");
      double missed = Math.ceil((now - at) / interval);
      Map<String, Object> r = new LinkedHashMap<>();
      r.put("node", node);
      r.put("missed", missed);
      r.put("status", missed >= deadAfter ? "dead" : missed >= 1 ? "suspect" : "alive");
      out.add(r);
    }
    return out;
  }
}
