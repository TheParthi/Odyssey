// Planted bug: instances that are still starting are left out of the surge total.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-132 Rolling deployment audit: after every event, available ≥ replicas − maxUnavailable and total ≤ replicas + maxSurge. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    long replicas = Json.lng(in.get("replicas"));
    long minAvailable = replicas - Json.lng(in.get("maxUnavailable"));
    long maxTotal = replicas + Json.lng(in.get("maxSurge"));
    long old = replicas;
    long starting = 0;
    long ready = 0;
    List<Object> violations = new ArrayList<>();
    List<Object> trace = Json.list(in.get("trace"));
    for (int i = 0; i < trace.size(); i++) {
      String ev = Json.str(trace.get(i));
      if (ev.equals("start")) starting++;
      else if (ev.equals("ready") || ev.equals("crash")) {
        if (starting == 0) throw new IllegalArgumentException("Event " + (i + 1) + " " + ev + ": no new instance is starting");
        starting--;
        if (ev.equals("ready")) ready++;
      } else {
        if (old == 0) throw new IllegalArgumentException("Event " + (i + 1) + " stop: no old instance left");
        old--;
      }
      long available = old + ready;
      long total = old + ready;
      if (available < minAvailable) violations.add("event " + (i + 1) + " " + ev + ": available " + available + " < " + minAvailable);
      if (total > maxTotal) violations.add("event " + (i + 1) + " " + ev + ": total " + total + " > " + maxTotal);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("violations", violations);
    out.put("complete", old == 0 && ready == replicas && starting == 0);
    return out;
  }
}
