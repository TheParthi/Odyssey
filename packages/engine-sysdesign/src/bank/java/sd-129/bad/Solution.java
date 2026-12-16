// Planted bug: a switch is allowed as soon as green is deployed, without a passing health check.
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-129 Blue-green cutover audit: replay the procedure and flag each step taken out of order. */
public final class Solution {
  private static final List<String> KNOWN = Arrays.asList("deploy-green", "health-ok", "health-fail", "switch", "smoke-ok", "smoke-fail", "rollback", "retire-blue");

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    String green = "none";
    String live = "blue";
    String smoke = "unknown";
    List<Object> violations = new ArrayList<>();
    List<Object> events = Json.list(in.get("events"));
    for (int index = 0; index < events.size(); index++) {
      String e = Json.str(events.get(index));
      if (!KNOWN.contains(e)) throw new IllegalArgumentException("Unknown event " + e);
      String reason = null;
      if (e.equals("deploy-green")) green = "deployed";
      else if (e.equals("health-ok") || e.equals("health-fail")) {
        if (!green.equals("deployed")) reason = "nothing deployed to check";
        else green = e.equals("health-ok") ? "ready" : "failed";
      } else if (e.equals("switch")) {
        if (green.equals("none")) reason = "green is not ready";
        else if (!live.equals("blue")) reason = "green is already live";
        else {
          live = "green";
          smoke = "unknown";
        }
      } else if (e.equals("smoke-ok") || e.equals("smoke-fail")) {
        if (!live.equals("green")) reason = "smoke tests run against live green";
        else smoke = e.equals("smoke-ok") ? "ok" : "fail";
      } else if (e.equals("rollback")) {
        if (!live.equals("green")) reason = "blue is already live";
        else live = "blue";
      } else if (!live.equals("green") || !smoke.equals("ok")) reason = "green smoke test has not passed";
      if (reason != null) {
        Map<String, Object> v = new LinkedHashMap<>();
        v.put("index", (long) index);
        v.put("event", e);
        v.put("reason", reason);
        violations.add(v);
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("valid", violations.isEmpty());
    out.put("live", live);
    out.put("violations", violations);
    return out;
  }
}
