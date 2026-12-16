// Planted bug: a call that answers after the deadline is still used live.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-112 Partial BFF response: optional parts fall back or go missing; a failed required part makes the whole response 503. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double deadline = Json.num(in.get("deadline"));
    if (!(deadline > 0)) throw new IllegalArgumentException("deadline must be positive");
    long status = 200;
    List<Object> parts = new ArrayList<>();
    List<Object> degraded = new ArrayList<>();
    double maxLatency = 0;
    for (Object raw : Json.list(in.get("calls"))) {
      Map<String, Object> c = Json.map(raw);
      String name = Json.str(c.get("name"));
      double latency = Json.num(c.get("latency"));
      if (!(latency >= 0)) throw new IllegalArgumentException(name + ": latency must be ≥ 0");
      boolean live = Json.bool(c.get("ok"));
      String source = live ? "live" : Json.bool(c.get("hasFallback")) ? "fallback" : "missing";
      if (!live && Json.bool(c.get("required"))) status = 503;
      Map<String, Object> part = new LinkedHashMap<>();
      part.put("name", name);
      part.put("source", source);
      parts.add(part);
      if (!live) degraded.add(name);
      maxLatency = Math.max(maxLatency, latency);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("status", status);
    out.put("parts", parts);
    out.put("degraded", degraded);
    out.put("latency", Math.min(deadline, maxLatency));
    return out;
  }
}
